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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../prisma';
import { PERSONNEL_ROLES, STAFF_ROLES } from '../common/constants/roles.constants';
import { MatieresService } from './matieres.service';
import { AffecterMatiereDto } from './dto/affecter-matiere.dto';
import { CreateMatiereDto } from './dto/create-matiere.dto';
import { UpdateMatiereDto } from './dto/update-matiere.dto';

@ApiTags('📚 Matières')
@ApiBearerAuth('JWT-auth')
@Controller('matieres')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MatieresController {
  constructor(private service: MatieresService) {}

  @Get()
  @Roles(...PERSONNEL_ROLES)
  findAll() {
    return this.service.findAll();
  }

  @Get('classe/:classeId')
  @Roles(...PERSONNEL_ROLES)
  byClasse(@Param('classeId') classeId: string) {
    return this.service.findByClasse(classeId);
  }

  @Get('enseignant/:enseignantId')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT)
  byEnseignant(@Param('enseignantId') enseignantId: string) {
    return this.service.findByEnseignant(enseignantId);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.DIRECTION)
  create(@Body() dto: CreateMatiereDto) {
    return this.service.create(dto);
  }

  @Post('affecter')
  @Roles(...STAFF_ROLES)
  affecter(@Body() dto: AffecterMatiereDto) {
    return this.service.affecter(dto);
  }

  @Patch('affectation/:id')
  @Roles(Role.ADMIN, Role.DIRECTION)
  updateAffectation(
    @Param('id') id: string,
    @Body() body: { coefficient?: number; enseignantId?: string },
  ) {
    return this.service.updateAffectation(id, body);
  }

  @Delete('affectation/:id')
  @Roles(Role.ADMIN, Role.DIRECTION)
  removeAffectation(@Param('id') id: string) {
    return this.service.removeAffectation(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.DIRECTION)
  update(@Param('id') id: string, @Body() dto: UpdateMatiereDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
