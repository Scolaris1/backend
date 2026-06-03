import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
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

const LOGIN_EXAMPLES = {
  admin: {
    summary: 'Administrateur (démo)',
    description:
      'Compte créé par `npx prisma db seed` — le token JWT est enregistré automatiquement après exécution',
    value: {
      email: 'admin@school.com',
      password: 'Admin1234!',
    },
  },
  invalid: {
    summary: 'Identifiants incorrects (401)',
    description: 'Exemple pour tester la réponse d\'erreur',
    value: {
      email: 'inconnu@school.com',
      password: 'mauvais-mot-de-passe',
    },
  },
} as const;

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Connexion utilisateur',
    description: `
Authentifie un utilisateur et retourne un **token JWT** (validité : 7 jours).

### Tester dans Swagger UI
1. Cliquer sur **Try it out**
2. Choisir l'exemple **Administrateur (démo)**
3. Cliquer sur **Execute**
4. Le token est appliqué automatiquement — tester ensuite **GET /api/auth/profile**
    `.trim(),
  })
  @ApiBody({
    type: LoginDto,
    examples: LOGIN_EXAMPLES,
  })
  @ApiResponse({
    status: 200,
    description: 'Connexion réussie — copier `access_token` ou laisser l\'auto-authorisation',
    type: LoginResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Email ou mot de passe incorrect, ou compte désactivé',
    type: HttpErrorDto,
  })
  login(@Body() body: LoginDto) {
    return this.authService.login(body.email, body.password);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Profil utilisateur connecté',
    description:
      'Route protégée — nécessite un token JWT (obtenu via **POST /auth/login** ou le bouton **Authorize**)',
  })
  @ApiResponse({ status: 200, description: 'Profil récupéré avec succès' })
  @ApiUnauthorizedResponse({
    description: 'Token manquant, expiré ou invalide',
    type: HttpErrorDto,
  })
  getProfile(@CurrentUser() user: { id: string }) {
    return this.authService.getProfile(user.id);
  }

  @Post('create-user')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Créer un utilisateur',
    description: 'Réservé aux administrateurs — nécessite un token JWT avec le rôle `ADMIN`',
  })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: 'Utilisateur créé avec succès' })
  @ApiForbiddenResponse({
    description: 'Accès refusé — rôle ADMIN requis',
    type: HttpErrorDto,
  })
  @ApiConflictResponse({
    description: 'Email déjà utilisé',
    type: HttpErrorDto,
  })
  createUser(@Body() body: CreateUserDto) {
    return this.authService.createUser(body);
  }
}
