import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { paginated } from '../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClasseDto } from './dto/create-classe.dto';
import { ListClassesDto } from './dto/list-classes.dto';
import { UpdateClasseDto } from './dto/update-classe.dto';

@Injectable()
export class ClassesService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: ListClassesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ClasseWhereInput = {};
    if (query.anneeScolaireId) where.anneeScolaireId = query.anneeScolaireId;
    if (query.search) {
      where.nom = { contains: query.search, mode: 'insensitive' };
    }

    const [data, total] = await Promise.all([
      this.prisma.classe.findMany({
        where,
        skip,
        take: limit,
        orderBy: { nom: 'asc' },
        include: {
          niveau: true,
          anneeScolaire: true,
          _count: { select: { eleves: true, matiereClasses: true } },
        },
      }),
      this.prisma.classe.count({ where }),
    ]);

    return paginated(data, total, page, limit);
  }

  async findOne(id: string) {
    const classe = await this.prisma.classe.findUnique({
      where: { id },
      include: {
        niveau: true,
        anneeScolaire: true,
        eleves: { include: { user: { select: { email: true, isVerified: true } } } },
        matiereClasses: {
          include: {
            matiere: true,
            enseignant: { select: { id: true, nom: true, prenom: true } },
          },
        },
        emploiDuTemps: true,
      },
    });
    if (!classe) throw new NotFoundException('Classe introuvable');
    return classe;
  }

  async getStats(id: string) {
    const classe = await this.findOne(id);
    const effectif = classe.eleves.length;
    const tauxRemplissage = Math.round((effectif / classe.capaciteMax) * 100);

    const notes = await this.prisma.note.findMany({
      where: { eleve: { classeId: id } },
      select: { valeur: true },
    });
    const moyenneGenerale =
      notes.length > 0
        ? Math.round((notes.reduce((s, n) => s + n.valeur, 0) / notes.length) * 10) / 10
        : 0;

    const absences = await this.prisma.absence.findMany({
      where: { eleve: { classeId: id } },
      select: { statut: true },
    });
    const absencesInjustifiees = absences.filter((a) => a.statut === 'NON_JUSTIFIEE').length;

    return {
      classe: {
        id: classe.id,
        nom: classe.nom,
        capaciteMax: classe.capaciteMax,
      },
      effectif,
      tauxRemplissage,
      moyenneGenerale,
      totalAbsences: absences.length,
      absencesInjustifiees,
      tauxAbsenteisme: effectif > 0 ? Math.round((absences.length / effectif) * 100) / 100 : 0,
    };
  }

  async create(dto: CreateClasseDto) {
    const exists = await this.prisma.classe.findFirst({
      where: { nom: dto.nom, anneeScolaireId: dto.anneeScolaireId },
    });
    if (exists) {
      throw new ConflictException('Une classe avec ce nom existe déjà pour cette année');
    }
    return this.prisma.classe.create({
      data: {
        nom: dto.nom,
        capaciteMax: dto.capaciteMax ?? 40,
        niveauId: dto.niveauId,
        anneeScolaireId: dto.anneeScolaireId,
      },
      include: { niveau: true, anneeScolaire: true },
    });
  }

  async update(id: string, dto: UpdateClasseDto) {
    await this.findOne(id);
    return this.prisma.classe.update({
      where: { id },
      data: {
        nom: dto.nom,
        capaciteMax: dto.capaciteMax,
        niveauId: dto.niveauId,
        anneeScolaireId: dto.anneeScolaireId,
      },
    });
  }

  async assignEleve(classeId: string, eleveId: string) {
    const classe = await this.findOne(classeId);
    const effectif = classe.eleves.length;
    if (effectif >= classe.capaciteMax) {
      throw new BadRequestException('Capacité maximale de la classe atteinte');
    }
    const eleve = await this.prisma.eleve.findUnique({ where: { id: eleveId } });
    if (!eleve) throw new NotFoundException('Élève introuvable');
    return this.prisma.eleve.update({
      where: { id: eleveId },
      data: { classeId },
    });
  }

  async removeEleve(classeId: string, eleveId: string) {
    const eleve = await this.prisma.eleve.findFirst({
      where: { id: eleveId, classeId },
    });
    if (!eleve) throw new NotFoundException('Élève non affecté à cette classe');
    return this.prisma.eleve.update({
      where: { id: eleveId },
      data: { classeId: null },
    });
  }

  async remove(id: string) {
    const classe = await this.findOne(id);
    if (classe.eleves.length > 0) {
      throw new ConflictException('Impossible de supprimer une classe non vide');
    }
    await this.prisma.classe.delete({ where: { id } });
    return { message: 'Classe supprimée' };
  }
}
