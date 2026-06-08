import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AffecterMatiereDto } from './dto/affecter-matiere.dto';
import { CreateMatiereDto } from './dto/create-matiere.dto';
import { UpdateMatiereDto } from './dto/update-matiere.dto';

@Injectable()
export class MatieresService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.matiere.findMany({
      orderBy: { nom: 'asc' },
      include: { _count: { select: { matiereClasses: true } } },
    });
  }

  async findOne(id: string) {
    const matiere = await this.prisma.matiere.findUnique({
      where: { id },
      include: {
        matiereClasses: {
          include: {
            classe: true,
            enseignant: { select: { id: true, nom: true, prenom: true } },
          },
        },
      },
    });
    if (!matiere) throw new NotFoundException('Matière introuvable');
    return matiere;
  }

  async create(dto: CreateMatiereDto) {
    const exists = await this.prisma.matiere.findUnique({ where: { code: dto.code } });
    if (exists) throw new ConflictException('Ce code matière existe déjà');
    return this.prisma.matiere.create({ data: dto });
  }

  async update(id: string, dto: UpdateMatiereDto) {
    await this.findOne(id);
    if (dto.code) {
      const dup = await this.prisma.matiere.findFirst({
        where: { code: dto.code, NOT: { id } },
      });
      if (dup) throw new ConflictException('Ce code matière existe déjà');
    }
    return this.prisma.matiere.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    const matiere = await this.findOne(id);
    if (matiere.matiereClasses.length > 0) {
      throw new ConflictException('Impossible de supprimer une matière avec des affectations');
    }
    await this.prisma.matiere.delete({ where: { id } });
    return { message: 'Matière supprimée' };
  }

  async affecter(dto: AffecterMatiereDto) {
    const exists = await this.prisma.matiereClasse.findUnique({
      where: { matiereId_classeId: { matiereId: dto.matiereId, classeId: dto.classeId } },
    });
    if (exists) {
      throw new ConflictException('Cette matière est déjà affectée à cette classe');
    }
    return this.prisma.matiereClasse.create({
      data: {
        matiereId: dto.matiereId,
        classeId: dto.classeId,
        enseignantId: dto.enseignantId,
        coefficient: dto.coefficient ?? 1,
      },
      include: { matiere: true, classe: true, enseignant: true },
    });
  }

  findByClasse(classeId: string) {
    return this.prisma.matiereClasse.findMany({
      where: { classeId },
      include: {
        matiere: true,
        enseignant: { select: { id: true, nom: true, prenom: true } },
      },
    });
  }

  findByEnseignant(enseignantId: string) {
    return this.prisma.matiereClasse.findMany({
      where: { enseignantId },
      include: { matiere: true, classe: true },
    });
  }

  async updateAffectation(id: string, data: { coefficient?: number; enseignantId?: string }) {
    const aff = await this.prisma.matiereClasse.findUnique({ where: { id } });
    if (!aff) throw new NotFoundException('Affectation introuvable');
    return this.prisma.matiereClasse.update({ where: { id }, data });
  }

  async removeAffectation(id: string) {
    const aff = await this.prisma.matiereClasse.findUnique({
      where: { id },
      include: { _count: { select: { notes: true } } },
    });
    if (!aff) throw new NotFoundException('Affectation introuvable');
    if (aff._count.notes > 0) {
      throw new ConflictException('Impossible de retirer une affectation avec des notes');
    }
    await this.prisma.matiereClasse.delete({ where: { id } });
    return { message: 'Affectation supprimée' };
  }
}
