import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { AuthService } from '../auth/auth.service';
import { paginated } from '../common/dto/pagination.dto';
import { generateMatricule } from '../common/utils/matricule.util';
import { normalizeEmail } from '../common/utils/email.util';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../prisma';
import { CreateEleveDto } from './dto/create-eleve.dto';
import { ListElevesDto } from './dto/list-eleves.dto';
import { UpdateEleveDto } from './dto/update-eleve.dto';

@Injectable()
export class ElevesService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async findAll(query: ListElevesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EleveWhereInput = {};
    if (query.classeId) where.classeId = query.classeId;
    if (query.search) {
      where.OR = [
        { nom: { contains: query.search, mode: 'insensitive' } },
        { prenom: { contains: query.search, mode: 'insensitive' } },
        { matricule: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.eleve.findMany({
        where,
        skip,
        take: limit,
        orderBy: { nom: 'asc' },
        include: {
          classe: { select: { id: true, nom: true } },
          user: { select: { email: true, isVerified: true } },
          _count: { select: { notes: true, absences: true } },
        },
      }),
      this.prisma.eleve.count({ where }),
    ]);

    return paginated(data, total, page, limit);
  }

  async findOne(id: string) {
    const eleve = await this.prisma.eleve.findUnique({
      where: { id },
      include: {
        classe: { include: { niveau: true, anneeScolaire: true } },
        user: { select: { id: true, email: true, isVerified: true, isActive: true } },
        parents: { include: { parent: true } },
        notes: { take: 10, orderBy: { createdAt: 'desc' } },
        absences: { take: 10, orderBy: { date: 'desc' } },
      },
    });
    if (!eleve) throw new NotFoundException('Élève introuvable');
    return eleve;
  }

  async create(dto: CreateEleveDto) {
    const matricule = await generateMatricule(this.prisma);
    let userId: string | undefined;

    if (dto.email) {
      const email = normalizeEmail(dto.email);
      const exists = await this.prisma.user.findUnique({ where: { email } });
      if (exists) throw new ConflictException('Cet email est déjà utilisé');

      const user = await this.prisma.user.create({
        data: {
          email,
          role: Role.ELEVE,
          password: null,
          isActive: false,
          isVerified: false,
        },
      });
      userId = user.id;
    }

    const eleve = await this.prisma.$transaction(async (tx) => {
      const created = await tx.eleve.create({
        data: {
          matricule,
          nom: dto.nom,
          prenom: dto.prenom,
          dateNaissance: new Date(dto.dateNaissance),
          lieuNaissance: dto.lieuNaissance,
          genre: dto.genre,
          classeId: dto.classeId,
          userId,
          groupeSanguin: dto.groupeSanguin,
          allergies: dto.allergies,
        },
      });

      if (dto.parentId && dto.lienParente) {
        await tx.eleveParent.create({
          data: {
            eleveId: created.id,
            parentId: dto.parentId,
            lienParente: dto.lienParente,
            estTuteurLegal: true,
          },
        });
      }

      return created;
    });

    if (userId) {
      await this.authService.sendSetupEmail(userId);
    }

    return this.findOne(eleve.id);
  }

  async update(id: string, dto: UpdateEleveDto) {
    await this.findOne(id);
    return this.prisma.eleve.update({
      where: { id },
      data: {
        nom: dto.nom,
        prenom: dto.prenom,
        dateNaissance: dto.dateNaissance ? new Date(dto.dateNaissance) : undefined,
        lieuNaissance: dto.lieuNaissance,
        genre: dto.genre,
        classeId: dto.classeId,
        groupeSanguin: dto.groupeSanguin,
        allergies: dto.allergies,
        infosMedicales: dto.infosMedicales,
      },
    });
  }

  async reinscrire(id: string, classeId: string) {
    await this.findOne(id);
    return this.prisma.eleve.update({
      where: { id },
      data: { classeId },
      include: { classe: true },
    });
  }

  async archive(id: string) {
    await this.findOne(id);
    await this.prisma.eleve.update({
      where: { id },
      data: { classeId: null },
    });
    const eleve = await this.prisma.eleve.findUnique({
      where: { id },
      include: { user: true },
    });
    if (eleve?.userId) {
      await this.prisma.user.update({
        where: { id: eleve.userId },
        data: { isActive: false },
      });
    }
    return { message: 'Élève archivé' };
  }

  async releve(id: string, periodeId?: string) {
    const eleve = await this.findOne(id);
    const notes = await this.prisma.note.findMany({
      where: {
        eleveId: id,
        ...(periodeId ? { periodeId } : {}),
      },
      include: {
        matiereClasse: { include: { matiere: true } },
        periode: true,
      },
    });

    const byMatiere = new Map<string, { matiere: string; notes: number[] }>();
    for (const n of notes) {
      const name = n.matiereClasse.matiere.nom;
      const entry = byMatiere.get(name) ?? { matiere: name, notes: [] };
      entry.notes.push(n.valeur);
      byMatiere.set(name, entry);
    }

    const moyennesParMatiere = [...byMatiere.values()].map((m) => ({
      matiere: m.matiere,
      nombreNotes: m.notes.length,
      moyenne: Math.round((m.notes.reduce((a, b) => a + b, 0) / m.notes.length) * 100) / 100,
    }));

    const moyenneGenerale =
      notes.length > 0
        ? Math.round((notes.reduce((s, n) => s + n.valeur, 0) / notes.length) * 10) / 10
        : null;

    return { eleve: { id: eleve.id, nom: eleve.nom, prenom: eleve.prenom }, notes, moyennesParMatiere, moyenneGenerale };
  }

  async certificat(id: string) {
    const eleve = await this.findOne(id);
    return {
      matricule: eleve.matricule,
      nom: eleve.nom,
      prenom: eleve.prenom,
      dateNaissance: eleve.dateNaissance,
      lieuNaissance: eleve.lieuNaissance,
      classe: eleve.classe?.nom ?? null,
      anneeScolaire: eleve.classe?.anneeScolaire?.libelle ?? null,
    };
  }
}
