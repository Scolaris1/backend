import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../prisma';
import { PERSONNEL_ROLES, STAFF_ROLES } from '../common/constants/roles.constants';
import { AnneeScolaireService } from './annee-scolaire.service';
import { CreateAnneeScolaireDto } from './dto/create-annee-scolaire.dto';
import { UpdateAnneeScolaireDto } from './dto/update-annee-scolaire.dto';

@ApiTags('📅 Années Scolaires')
@ApiBearerAuth('JWT-auth')
@Controller('annees-scolaires')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AnneeScolaireController {
  constructor(private service: AnneeScolaireService) {}

  @Get()
  @Roles(...PERSONNEL_ROLES)
  @ApiOperation({ summary: 'Liste des années scolaires' })
  findAll() {
    return this.service.findAll();
  }

  @Get('active')
  @Roles(...PERSONNEL_ROLES)
  @ApiOperation({ summary: 'Année scolaire active' })
  findActive() {
    return this.service.findActive();
  }

  @Get(':id')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT, Role.SURVEILLANT)
  @ApiOperation({ summary: 'Détail année scolaire' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.DIRECTION)
  create(@Body() dto: CreateAnneeScolaireDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.DIRECTION)
  update(@Param('id') id: string, @Body() dto: UpdateAnneeScolaireDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/activate')
  @Roles(Role.ADMIN, Role.DIRECTION)
  activate(@Param('id') id: string) {
    return this.service.activate(id);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
