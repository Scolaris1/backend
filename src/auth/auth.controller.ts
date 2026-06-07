import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiConflictResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './decorators/roles.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { Role } from '../prisma';
import { LoginDto } from './dto/login.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginResponseDto } from './dto/auth-response.dto';
import { HttpErrorDto } from './dto/error-response.dto';
import { ActivateDto } from './dto/activate.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResendInvitationDto } from './dto/resend-invitation.dto';

const LOGIN_EXAMPLES = {
  admin: {
    summary: 'Administrateur (démo)',
    description: 'Compte créé par `npx prisma db seed`',
    value: {
      email: 'admin@school.com',
      password: 'Admin1234!',
    },
  },
} as const;

@ApiTags('🔐 Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Connexion utilisateur',
    description:
      'Retourne un JWT et le profil utilisateur avec `redirectTo` pour la redirection frontend selon le rôle.',
  })
  @ApiBody({ type: LoginDto, examples: LOGIN_EXAMPLES })
  @ApiResponse({ status: 200, type: LoginResponseDto })
  @ApiUnauthorizedResponse({ type: HttpErrorDto })
  login(@Body() body: LoginDto) {
    return this.authService.login(body.email, body.password);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Profil de l\'utilisateur connecté' })
  @ApiUnauthorizedResponse({ type: HttpErrorDto })
  getProfile(@CurrentUser() user: { id: string }) {
    return this.authService.getProfile(user.id);
  }

  @Post('create-user')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Créer un utilisateur + envoyer l\'invitation email',
    description: `
Crée le compte utilisateur (sans mot de passe) et envoie automatiquement
un email d'invitation avec un lien d'activation valable **72 heures**.

Pour créer un dossier complet (enseignant, parent…), préférez **POST /users/invite**.
    `,
  })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: 'Utilisateur créé, invitation envoyée' })
  @ApiForbiddenResponse({ type: HttpErrorDto })
  @ApiConflictResponse({ type: HttpErrorDto })
  createUser(@Body() body: CreateUserDto) {
    return this.authService.createUser(body);
  }

  @Post('resend-invitation')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Renvoyer l\'email d\'invitation',
    description:
      'Génère un nouveau token (72h) et renvoie l\'email d\'activation. Utile si le lien a expiré.',
  })
  @ApiBody({ type: ResendInvitationDto })
  @ApiResponse({ status: 200, description: 'Invitation renvoyée' })
  resendInvitation(@Body() body: ResendInvitationDto) {
    return this.authService.resendInvitation(body.email);
  }

  @Get('verify-token')
  @ApiOperation({
    summary: 'Vérifier la validité d\'un token d\'invitation',
    description: `
Endpoint appelé par le frontend au chargement de **/auth/setup**
pour vérifier si le token est valide avant d'afficher le formulaire.

Codes retournés si invalide : \`TOKEN_INVALID\`, \`TOKEN_USED\`, \`TOKEN_EXPIRED\`.
    `,
  })
  @ApiQuery({ name: 'token', description: 'Token extrait de l\'URL', required: true })
  verifyToken(@Query('token') token: string) {
    return this.authService.verifySetupToken(token);
  }

  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Activer son compte via le lien d\'invitation',
    description: `
Appelé depuis **/auth/setup?token=...**
L'utilisateur choisit son mot de passe, le compte est activé et un **JWT est retourné**
pour le connecter directement (avec \`redirectTo\` selon le rôle).

Token valable **72 heures**, usage unique.
    `,
  })
  @ApiBody({ type: ActivateDto })
  @ApiResponse({ status: 200, type: LoginResponseDto })
  activate(@Body() dto: ActivateDto) {
    return this.authService.activate(dto);
  }

  @Post('resend-setup')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Renvoyer l\'email d\'activation (public)',
    description:
      'Pour un compte invité mais pas encore activé. Réponse identique si l\'email n\'existe pas.',
  })
  @ApiBody({ type: ResendInvitationDto })
  resendSetup(@Body() body: ResendInvitationDto) {
    return this.authService.resendSetupEmail(body.email);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Demander un lien de réinitialisation de mot de passe',
    description: `
Si le compte existe et est activé, un email avec un lien de reset est envoyé.
La réponse est **toujours la même** (sécurité). Token valable **15 minutes**.
    `,
  })
  @ApiBody({ type: ForgotPasswordDto })
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.forgotPassword(body);
  }

  @Get('verify-reset-token')
  @ApiOperation({
    summary: 'Vérifier un token de réinitialisation',
    description: 'Appelé par **/auth/reset-password** avant affichage du formulaire.',
  })
  @ApiQuery({ name: 'token', required: true })
  verifyResetToken(@Query('token') token: string) {
    return this.authService.verifyResetToken(token);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Réinitialiser le mot de passe via le lien email',
    description:
      'Contrairement à **/activate**, ne connecte pas automatiquement — l\'utilisateur doit repasser par /login.',
  })
  @ApiBody({ type: ResetPasswordDto })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
}
