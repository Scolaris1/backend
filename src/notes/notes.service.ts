import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../prisma';
import type { User } from '../generated/prisma/client';
import { STAFF_ROLES } from '../common/constants/roles.constants';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';

@Injectable()
export class NotesService {
  constructor(private prisma: PrismaService) {}

  private async resolveEnseignantId(user: User, matiereClasseId: string): Promise<string> {
    const aff = await this.prisma.matiereClasse.findUnique({
      where: { id: matiereClasseId },
      select: { enseignantId: true },
    });
    if (!aff) throw new NotFoundException('Affectation matière/classe introuvable');

    if (STAFF_ROLES.includes(user.role)) {
      return aff.enseignantId;
    }

    if (user.role === Role.ENSEIGNANT) {
      const enseignant = await this.prisma.enseignant.findUnique({
        where: { userId: user.id },
      });
      if (!enseignant) throw new ForbiddenException('Profil enseignant introuvable');
      if (enseignant.id !== aff.enseignantId) {
        throw new ForbiddenException('Vous ne pouvez saisir des notes que pour vos matières');
      }
      return enseignant.id;
    }

    throw new ForbiddenException('Droits insuffisants pour saisir une note');
  }

  private async assertCanManageNote(user: User, noteId: string) {
    const note = await this.prisma.note.findUnique({
      where: { id: noteId },
      include: { matiereClasse: { select: { enseignantId: true } } },
    });
    if (!note) throw new NotFoundException('Note introuvable');

    if (STAFF_ROLES.includes(user.role)) return note;

    if (user.role === Role.ENSEIGNANT) {
      const enseignant = await this.prisma.enseignant.findUnique({
        where: { userId: user.id },
      });
      if (!enseignant || enseignant.id !== note.matiereClasse.enseignantId) {
        throw new ForbiddenException('Vous ne pouvez modifier que vos propres notes');
      }
      return note;
    }

    throw new ForbiddenException('Droits insuffisants');
  }

  async create(dto: CreateNoteDto, user: User) {
    const [eleve, matiereClasse, periode] = await Promise.all([
      this.prisma.eleve.findUnique({ where: { id: dto.eleveId } }),
      this.prisma.matiereClasse.findUnique({
        where: { id: dto.matiereClasseId },
        include: { matiere: true, classe: true },
      }),
      this.prisma.periode.findUnique({ where: { id: dto.periodeId } }),
    ]);

    if (!eleve) throw new NotFoundException('Élève introuvable');
    if (!matiereClasse) throw new NotFoundException('Affectation matière/classe introuvable');
    if (!periode) throw new NotFoundException('Période introuvable');

    if (!eleve.classeId) {
      throw new BadRequestException("L'élève n'est affecté à aucune classe");
    }
    if (eleve.classeId !== matiereClasse.classeId) {
      throw new BadRequestException('Cette matière n\'est pas enseignée dans la classe de l\'élève');
    }

    const enseignantId = await this.resolveEnseignantId(user, dto.matiereClasseId);

    return this.prisma.note.create({
      data: {
        eleveId: dto.eleveId,
        matiereClasseId: dto.matiereClasseId,
        periodeId: dto.periodeId,
        valeur: dto.valeur,
        appreciation: dto.appreciation,
        enseignantId,
      },
      include: {
        matiereClasse: { include: { matiere: true } },
        periode: true,
        enseignant: { select: { nom: true, prenom: true } },
      },
    });
  }

  async update(id: string, dto: UpdateNoteDto, user: User) {
    await this.assertCanManageNote(user, id);
    return this.prisma.note.update({
      where: { id },
      data: {
        valeur: dto.valeur,
        appreciation: dto.appreciation,
      },
      include: {
        matiereClasse: { include: { matiere: true } },
        periode: true,
      },
    });
  }

  async remove(id: string, user: User) {
    await this.assertCanManageNote(user, id);
    await this.prisma.note.delete({ where: { id } });
    return { message: 'Note supprimée' };
  }
}
