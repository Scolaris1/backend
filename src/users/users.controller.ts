import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../prisma';
import { InviteUserDto, ResendInviteDto } from './dto/invite-user.dto';
import { UsersService } from './users.service';
import { HttpErrorDto } from '../auth/dto/error-response.dto';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Post('invite')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DIRECTION, Role.SECRETAIRE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Inviter un utilisateur',
    description:
      "Crée le compte (inactif), envoie un email avec lien d'activation valable 72h. Aucun mot de passe n'est défini par l'admin.",
  })
  @ApiForbiddenResponse({ type: HttpErrorDto })
  @ApiConflictResponse({ type: HttpErrorDto })
  invite(@Body() dto: InviteUserDto) {
    return this.usersService.invite(dto);
  }

  @Post('resend-invite')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DIRECTION, Role.SECRETAIRE)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: "Renvoyer l'email d'invitation",
    description: 'Génère un nouveau lien si l\'invitation précédente a expiré.',
  })
  resendInvite(@Body() body: ResendInviteDto) {
    return this.usersService.resendInvite(body.email);
  }
}
