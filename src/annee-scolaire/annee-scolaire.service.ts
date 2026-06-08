import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAnneeScolaireDto } from './dto/create-annee-scolaire.dto';
import { UpdateAnneeScolaireDto } from './dto/update-annee-scolaire.dto';

@Injectable()
export class AnneeScolaireService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.anneeScolaire.findMany({
      orderBy: { dateDebut: 'desc' },
      include: {
        _count: { select: { classes: true, periodes: true } },
      },
    });
  }

  async findActive() {
    const active = await this.prisma.anneeScolaire.findFirst({
      where: { estActive: true },
      include: {
        periodes: { orderBy: { dateDebut: 'asc' } },
        _count: { select: { classes: true, periodes: true } },
      },
    });
    if (!active) throw new NotFoundException('Aucune année scolaire active');
    return active;
  }

  async findOne(id: string) {
    const annee = await this.prisma.anneeScolaire.findUnique({
      where: { id },
      include: { classes: true, periodes: true },
    });
    if (!annee) throw new NotFoundException('Année scolaire introuvable');
    return annee;
  }

  async create(dto: CreateAnneeScolaireDto) {
    if (new Date(dto.dateFin) <= new Date(dto.dateDebut)) {
      throw new BadRequestException('dateFin doit être après dateDebut');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.estActive) {
        await tx.anneeScolaire.updateMany({
          where: { estActive: true },
          data: { estActive: false },
        });
      }
      return tx.anneeScolaire.create({
        data: {
          libelle: dto.libelle,
          dateDebut: new Date(dto.dateDebut),
          dateFin: new Date(dto.dateFin),
          estActive: dto.estActive ?? false,
        },
      });
    });
  }

  async update(id: string, dto: UpdateAnneeScolaireDto) {
    await this.findOne(id);
    if (dto.dateDebut && dto.dateFin && new Date(dto.dateFin) <= new Date(dto.dateDebut)) {
      throw new BadRequestException('dateFin doit être après dateDebut');
    }
    return this.prisma.anneeScolaire.update({
      where: { id },
      data: {
        libelle: dto.libelle,
        dateDebut: dto.dateDebut ? new Date(dto.dateDebut) : undefined,
        dateFin: dto.dateFin ? new Date(dto.dateFin) : undefined,
        estActive: dto.estActive,
      },
    });
  }

  async activate(id: string) {
    await this.findOne(id);
    return this.prisma.$transaction(async (tx) => {
      await tx.anneeScolaire.updateMany({
        where: { estActive: true },
        data: { estActive: false },
      });
      return tx.anneeScolaire.update({
        where: { id },
        data: { estActive: true },
      });
    });
  }

  async remove(id: string) {
    const annee = await this.findOne(id);
    if (annee.classes.length > 0) {
      throw new ConflictException('Impossible de supprimer une année avec des classes');
    }
    await this.prisma.anneeScolaire.delete({ where: { id } });
    return { message: 'Année scolaire supprimée' };
  }
}
