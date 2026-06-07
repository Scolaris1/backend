import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcryptjs';
import { Role } from '../prisma';
import { ActivateDto } from './dto/activate.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RESET_TOKEN_TTL_MS, SETUP_TOKEN_TTL_MS } from '../common/constants/auth.constants';
import { normalizeEmail } from '../common/utils/email.util';
import { getRoleRedirectPath } from '../common/utils/role-redirect.util';

type ProfileNames = { nom: string; prenom: string };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  private getProfileNames(user: {
    enseignant?: { nom: string; prenom: string } | null;
    parent?: { nom: string; prenom: string } | null;
    eleve?: { nom: string; prenom: string } | null;
  }): ProfileNames {
    const profil = user.enseignant ?? user.parent ?? user.eleve;
    return {
      nom: profil?.nom ?? 'Utilisateur',
      prenom: profil?.prenom ?? '',
    };
  }

  private signToken(user: { id: string; email: string; role: Role }) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return this.jwtService.sign(payload);
  }

  private formatAuthUser(user: {
    id: string;
    email: string;
    role: Role;
    enseignant?: { nom: string; prenom: string } | null;
    parent?: { nom: string; prenom: string } | null;
    eleve?: { nom: string; prenom: string } | null;
  }) {
    const { nom, prenom } = this.getProfileNames(user);
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      nom,
      prenom,
      redirectTo: getRoleRedirectPath(user.role),
    };
  }

  private async findUserByEmail(email: string) {
    const normalized = normalizeEmail(email);
    return this.prisma.user.findFirst({
      where: {
        email: { equals: normalized, mode: 'insensitive' },
      },
      include: {
        enseignant: true,
        parent: true,
        eleve: true,
      },
    });
  }

  async login(email: string, password: string) {
    const user = await this.findUserByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Compte inactif. Vérifiez votre email ou contactez l\'administration.',
      );
    }

    if (!user.password) {
      throw new UnauthorizedException(
        'Compte non activé. Consultez l\'email d\'invitation que vous avez reçu.',
      );
    }

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    if (!user.isVerified) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
      });
    }

    return {
      access_token: this.signToken(user),
      user: this.formatAuthUser(user),
    };
  }

  /** Crée un compte sans mot de passe et envoie l'email d'invitation (72h). */
  async createUser(dto: CreateUserDto) {
    const email = normalizeEmail(dto.email);

    if (dto.role === Role.ADMIN) {
      throw new BadRequestException(
        'Les comptes administrateur se créent via le déploiement initial',
      );
    }

    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) {
      throw new ConflictException('Cet email est déjà utilisé');
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        role: dto.role,
        password: null,
        isActive: false,
        isVerified: false,
      },
    });

    await this.sendSetupEmail(user.id);
    this.logger.log(`Compte créé et invitation envoyée : ${user.email}`);

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      message: `Invitation envoyée à ${user.email}`,
    };
  }

  async sendSetupEmail(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        enseignant: true,
        parent: true,
        eleve: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    if (user.isVerified) {
      throw new BadRequestException('Ce compte est déjà activé');
    }

    await this.prisma.setupToken.deleteMany({ where: { userId } });

    const token = randomUUID();
    await this.prisma.setupToken.create({
      data: {
        userId,
        token,
        expiresAt: new Date(Date.now() + SETUP_TOKEN_TTL_MS),
      },
    });

    const { nom, prenom } = this.getProfileNames(user);

    const mailResult = await this.mailService.sendWelcomeEmail({
      to: user.email,
      nom,
      prenom,
      role: user.role,
      setupToken: token,
    });

    return {
      message: mailResult.sent
        ? `Invitation envoyée à ${user.email}`
        : `Invitation créée pour ${user.email} (email non envoyé — voir les logs ou le lien dev)`,
      devSetupUrl: mailResult.devUrl,
      emailSent: mailResult.sent,
    };
  }

  async verifySetupToken(token: string) {
    const setupToken = await this.prisma.setupToken.findUnique({
      where: { token },
      include: {
        user: {
          include: {
            enseignant: { select: { nom: true, prenom: true } },
            parent: { select: { nom: true, prenom: true } },
            eleve: { select: { nom: true, prenom: true } },
          },
        },
      },
    });

    if (!setupToken) {
      return {
        valid: false,
        message: 'Lien invalide',
        code: 'TOKEN_INVALID',
      };
    }

    if (setupToken.used) {
      return {
        valid: false,
        message: 'Lien déjà utilisé',
        code: 'TOKEN_USED',
      };
    }

    if (setupToken.expiresAt < new Date()) {
      return {
        valid: false,
        message: 'Lien expiré',
        code: 'TOKEN_EXPIRED',
      };
    }

    if (setupToken.user.isVerified) {
      return {
        valid: false,
        message: 'Ce compte est déjà activé. Connectez-vous.',
        alreadyActive: true,
      };
    }

    const { nom, prenom } = this.getProfileNames(setupToken.user);

    return {
      valid: true,
      email: setupToken.user.email,
      role: setupToken.user.role,
      nom,
      prenom,
    };
  }

  async activate(dto: ActivateDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Les mots de passe ne correspondent pas');
    }

    const setupToken = await this.prisma.setupToken.findUnique({
      where: { token: dto.token },
      include: {
        user: {
          include: {
            enseignant: { select: { nom: true, prenom: true } },
            parent: { select: { nom: true, prenom: true } },
            eleve: { select: { nom: true, prenom: true } },
          },
        },
      },
    });

    if (!setupToken || setupToken.used) {
      throw new BadRequestException('Lien invalide ou déjà utilisé');
    }

    if (setupToken.expiresAt < new Date()) {
      throw new BadRequestException(
        'Ce lien a expiré. Contactez l\'administration.',
      );
    }

    if (setupToken.user.isVerified) {
      throw new BadRequestException('Ce compte est déjà activé');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: setupToken.userId },
        data: {
          password: hashedPassword,
          isVerified: true,
          isActive: true,
        },
      });

      await tx.setupToken.update({
        where: { id: setupToken.id },
        data: { used: true },
      });
    });

    const user = setupToken.user;

    return {
      access_token: this.signToken(user),
      user: this.formatAuthUser(user),
      message: 'Compte activé avec succès',
    };
  }

  /** Renvoi public (page /setup) — ne révèle pas si l'email existe. */
  async resendSetupEmail(email: string) {
    const genericMessage =
      'Si ce compte existe, un email a été renvoyé.';

    const user = await this.findUserByEmail(email);
    if (!user) {
      return { message: genericMessage };
    }

    if (user.isVerified) {
      throw new BadRequestException('Ce compte est déjà activé');
    }

    return this.sendSetupEmail(user.id);
  }

  /** Renvoi par admin / secrétaire — ne révèle pas si l'email existe. */
  async resendInvitation(email: string) {
    const genericMessage =
      'Si ce compte existe, un email a été renvoyé.';

    const user = await this.findUserByEmail(email);
    if (!user) {
      return { message: genericMessage };
    }

    if (user.isVerified) {
      throw new BadRequestException('Ce compte est déjà activé');
    }

    return this.sendSetupEmail(user.id);
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const genericMessage =
      'Si ce compte existe, un email a été envoyé.';

    const user = await this.findUserByEmail(dto.email);

    if (!user || !user.isVerified || !user.isActive) {
      return { message: genericMessage };
    }

    await this.prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    const token = randomUUID();
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    const { nom, prenom } = this.getProfileNames(user);
    const mailResult = await this.mailService.sendPasswordResetEmail({
      to: user.email,
      nom,
      prenom,
      resetToken: token,
    });

    const response: {
      message: string;
      devResetUrl?: string;
      emailSent?: boolean;
    } = {
      message: mailResult.sent
        ? 'Un email de réinitialisation a été envoyé. Vérifiez votre boîte de réception.'
        : genericMessage,
      emailSent: mailResult.sent,
    };

    if (mailResult.devUrl) {
      response.devResetUrl = mailResult.devUrl;
    }

    return response;
  }

  async verifyResetToken(token: string) {
    const reset = await this.prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!reset) {
      return { valid: false, message: 'Lien invalide', code: 'TOKEN_INVALID' };
    }

    if (reset.used) {
      return { valid: false, message: 'Lien déjà utilisé', code: 'TOKEN_USED' };
    }

    if (reset.expiresAt < new Date()) {
      return {
        valid: false,
        message: 'Lien expiré',
        code: 'TOKEN_EXPIRED',
      };
    }

    return { valid: true, email: reset.user.email };
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Les mots de passe ne correspondent pas');
    }

    const reset = await this.prisma.passwordResetToken.findUnique({
      where: { token: dto.token },
    });

    if (!reset || reset.used) {
      throw new BadRequestException('Lien invalide ou déjà utilisé');
    }

    if (reset.expiresAt < new Date()) {
      throw new BadRequestException('Ce lien a expiré');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: reset.userId },
        data: { password: hashedPassword },
      });
      await tx.passwordResetToken.update({
        where: { id: reset.id },
        data: { used: true },
      });
    });

    return { message: 'Mot de passe mis à jour. Vous pouvez vous connecter.' };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        enseignant: true,
        parent: true,
        eleve: true,
      },
    });
    return user;
  }
}
