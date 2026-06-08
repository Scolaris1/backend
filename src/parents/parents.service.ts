import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { AuthService } from '../auth/auth.service';
import { paginated, PaginationDto } from '../common/dto/pagination.dto';
import { normalizeEmail } from '../common/utils/email.util';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../prisma';
import { CreateParentDto } from './dto/create-parent.dto';
import { UpdateParentDto } from './dto/update-parent.dto';

@Injectable()
export class ParentsService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async findAll(query: PaginationDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ParentWhereInput = {};
    if (query.search) {
      where.OR = [
        { nom: { contains: query.search, mode: 'insensitive' } },
        { prenom: { contains: query.search, mode: 'insensitive' } },
        { user: { email: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.parent.findMany({
        where,
        skip,
        take: limit,
        orderBy: { nom: 'asc' },
        include: {
          user: { select: { email: true, isActive: true, isVerified: true } },
          eleves: {
            include: {
              eleve: {
                select: {
                  id: true,
                  nom: true,
                  prenom: true,
                  classe: { select: { nom: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.parent.count({ where }),
    ]);

    return paginated(data, total, page, limit);
  }

  async findOne(id: string) {
    const parent = await this.prisma.parent.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, isActive: true, isVerified: true } },
        eleves: {
          include: {
            eleve: {
              include: { classe: true, user: { select: { email: true, isVerified: true } } },
            },
          },
        },
      },
    });
    if (!parent) throw new NotFoundException('Parent introuvable');
    return parent;
  }

  async findByUserId(userId: string) {
    const parent = await this.prisma.parent.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });
    if (!parent) throw new NotFoundException('Profil parent introuvable');
    return parent;
  }

  async dashboard(userId: string) {
    const parent = await this.findByUserId(userId);
    const liens = await this.prisma.eleveParent.findMany({
      where: { parentId: parent.id },
      include: {
        eleve: {
          include: {
            classe: true,
            notes: { take: 5, orderBy: { createdAt: 'desc' } },
            absences: { where: { statut: 'NON_JUSTIFIEE' } },
            paiements: { where: { statut: 'EN_RETARD' } },
          },
        },
      },
    });

    return {
      parent: { nom: parent.nom, prenom: parent.prenom },
      enfants: liens.map((l) => ({
        eleve: {
          nom: `${l.eleve.prenom} ${l.eleve.nom}`,
          classe: l.eleve.classe?.nom ?? 'Non affecté',
        },
        lienParente: l.lienParente,
        stats: {
          moyenneGenerale: l.eleve.notes.length
            ? Math.round(
                (l.eleve.notes.reduce((s, n) => s + n.valeur, 0) / l.eleve.notes.length) * 10,
              ) / 10
            : null,
          absencesNonJustifiees: l.eleve.absences.length,
          paiementsEnRetard: l.eleve.paiements.length,
          messagesNonLus: 0,
        },
        dernieresNotes: l.eleve.notes,
      })),
    };
  }

  async create(dto: CreateParentDto) {
    const email = normalizeEmail(dto.email);
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Cet email est déjà utilisé');

    const parent = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          role: Role.PARENT,
          password: null,
          isActive: false,
          isVerified: false,
        },
      });

      const created = await tx.parent.create({
        data: {
          userId: user.id,
          nom: dto.nom,
          prenom: dto.prenom,
          genre: dto.genre,
          telephone: dto.telephone,
          profession: dto.profession,
          adresse: dto.adresse,
        },
      });

      if (dto.enfants?.length) {
        await tx.eleveParent.createMany({
          data: dto.enfants.map((e) => ({
            parentId: created.id,
            eleveId: e.eleveId,
            lienParente: e.lienParente,
            estTuteurLegal: e.estTuteurLegal ?? false,
          })),
        });
      }

      return created;
    });

    await this.authService.sendSetupEmail(parent.userId);
    const full = await this.findOne(parent.id);
    return { ...full, message: `Invitation envoyée à ${email}` };
  }

  async update(id: string, dto: UpdateParentDto) {
    await this.findOne(id);
    return this.prisma.parent.update({ where: { id }, data: dto });
  }

  async linkEnfant(
    parentId: string,
    body: { eleveId: string; lienParente: string; estTuteurLegal?: boolean },
  ) {
    await this.findOne(parentId);
    return this.prisma.eleveParent.create({
      data: {
        parentId,
        eleveId: body.eleveId,
        lienParente: body.lienParente,
        estTuteurLegal: body.estTuteurLegal ?? false,
      },
    });
  }

  async unlinkEnfant(parentId: string, eleveId: string) {
    const link = await this.prisma.eleveParent.findFirst({
      where: { parentId, eleveId },
    });
    if (!link) throw new NotFoundException('Lien parent-enfant introuvable');
    await this.prisma.eleveParent.delete({ where: { id: link.id } });
    return { message: 'Lien supprimé' };
  }

  async deactivate(id: string) {
    const parent = await this.findOne(id);
    await this.prisma.user.update({
      where: { id: parent.user.id },
      data: { isActive: false },
    });
    return { message: 'Compte parent désactivé' };
  }
}
