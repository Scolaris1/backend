import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNiveauDto } from './dto/create-niveau.dto';
import { UpdateNiveauDto } from './dto/update-niveau.dto';

@Injectable()
export class NiveauxService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.niveau.findMany({
      orderBy: { ordre: 'asc' },
      include: { _count: { select: { classes: true } } },
    });
  }

  async findOne(id: string) {
    const niveau = await this.prisma.niveau.findUnique({
      where: { id },
      include: { classes: true },
    });
    if (!niveau) throw new NotFoundException('Niveau introuvable');
    return niveau;
  }

  create(dto: CreateNiveauDto) {
    return this.prisma.niveau.create({ data: dto });
  }

  async update(id: string, dto: UpdateNiveauDto) {
    await this.findOne(id);
    return this.prisma.niveau.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    const niveau = await this.findOne(id);
    if (niveau.classes.length > 0) {
      throw new ConflictException('Impossible de supprimer un niveau avec des classes');
    }
    await this.prisma.niveau.delete({ where: { id } });
    return { message: 'Niveau supprimé' };
  }
}
