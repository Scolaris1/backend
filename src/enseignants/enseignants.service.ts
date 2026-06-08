import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { AuthService } from '../auth/auth.service';
import { paginated, PaginationDto } from '../common/dto/pagination.dto';
import { normalizeEmail } from '../common/utils/email.util';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../prisma';
import { CreateEnseignantDto } from './dto/create-enseignant.dto';
import { UpdateEnseignantDto } from './dto/update-enseignant.dto';

@Injectable()
export class EnseignantsService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async findAll(query: PaginationDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EnseignantWhereInput = {};
    if (query.search) {
      where.OR = [
        { nom: { contains: query.search, mode: 'insensitive' } },
        { prenom: { contains: query.search, mode: 'insensitive' } },
        { user: { email: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.enseignant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { nom: 'asc' },
        include: {
          user: { select: { email: true, isActive: true, isVerified: true } },
          _count: { select: { matiereClasses: true } },
        },
      }),
      this.prisma.enseignant.count({ where }),
    ]);

    return paginated(data, total, page, limit);
  }

  async findOne(id: string) {
    const enseignant = await this.prisma.enseignant.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, isActive: true, isVerified: true } },
        matiereClasses: {
          include: { matiere: true, classe: true },
        },
      },
    });
    if (!enseignant) throw new NotFoundException('Enseignant introuvable');
    return enseignant;
  }

  async findByUserId(userId: string) {
    const enseignant = await this.prisma.enseignant.findUnique({
      where: { userId },
      include: { user: { select: { email: true, isVerified: true } } },
    });
    if (!enseignant) throw new NotFoundException('Profil enseignant introuvable');
    return enseignant;
  }

  async myClasses(userId: string) {
    const enseignant = await this.findByUserId(userId);
    return this.prisma.matiereClasse.findMany({
      where: { enseignantId: enseignant.id },
      include: { matiere: true, classe: { include: { niveau: true } } },
    });
  }

  async create(dto: CreateEnseignantDto) {
    const email = normalizeEmail(dto.email);
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Cet email est déjà utilisé');

    const enseignant = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          role: Role.ENSEIGNANT,
          password: null,
          isActive: false,
          isVerified: false,
        },
      });
      return tx.enseignant.create({
        data: {
          userId: user.id,
          nom: dto.nom,
          prenom: dto.prenom,
          genre: dto.genre,
          telephone: dto.telephone,
          adresse: dto.adresse,
        },
        include: { user: { select: { email: true } } },
      });
    });

    await this.authService.sendSetupEmail(enseignant.userId);

    return {
      ...enseignant,
      message: `Invitation envoyée à ${email}`,
    };
  }

  async update(id: string, dto: UpdateEnseignantDto) {
    await this.findOne(id);
    return this.prisma.enseignant.update({ where: { id }, data: dto });
  }

  async deactivate(id: string) {
    const enseignant = await this.findOne(id);
    await this.prisma.user.update({
      where: { id: enseignant.userId },
      data: { isActive: false },
    });
    return { message: 'Compte enseignant désactivé' };
  }

  async reactivate(id: string) {
    const enseignant = await this.findOne(id);
    await this.prisma.user.update({
      where: { id: enseignant.userId },
      data: { isActive: true },
    });
    return { message: 'Compte enseignant réactivé' };
  }
}
