import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
//import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { InviteUserDto, Genre } from './dto/invite-user.dto';
import { normalizeEmail } from '../common/utils/email.util';
import { Role } from '../prisma';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async invite(dto: InviteUserDto) {
    dto.email = normalizeEmail(dto.email);

    if (dto.role === Role.ADMIN) {
      throw new BadRequestException(
        'Les comptes administrateur se créent via le déploiement initial',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      if (existing.isVerified) {
        throw new ConflictException('Cet email est déjà utilisé');
      }
      throw new ConflictException(
        "Une invitation est déjà en attente pour cet email. Utilisez « renvoyer l'invitation.",
      );
    }

    const genre = dto.genre ?? Genre.MASCULIN;

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: dto.email,
          role: dto.role,
          password: null,
          isActive: false,
          isVerified: false,
        },
      });

      if (dto.role === Role.ENSEIGNANT) {
        await tx.enseignant.create({
          data: {
            userId: created.id,
            nom: dto.nom,
            prenom: dto.prenom,
            genre,
          },
        });
      } else if (dto.role === Role.PARENT) {
        await tx.parent.create({
          data: {
            userId: created.id,
            nom: dto.nom,
            prenom: dto.prenom,
            genre,
            telephone: dto.telephone ?? '',
          },
        });
      }

      return created;
    });

    await this.authService.sendSetupEmail(user.id);

    return {
      message: `Invitation envoyée à ${dto.email}`,
      userId: user.id,
      email: user.email,
      role: user.role,
    };
  }

  async resendInvite(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new NotFoundException('Aucun compte trouvé pour cet email');
    }

    if (user.isVerified) {
      throw new BadRequestException('Ce compte est déjà activé');
    }

    return this.authService.sendSetupEmail(user.id);
  }
}
