import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../prisma';
import { PERSONNEL_ROLES, STAFF_ROLES } from '../common/constants/roles.constants';
import { ElevesService } from './eleves.service';
import { CreateEleveDto } from './dto/create-eleve.dto';
import { ListElevesDto } from './dto/list-eleves.dto';
import { UpdateEleveDto } from './dto/update-eleve.dto';

@ApiTags('🎓 Élèves')
@ApiBearerAuth('JWT-auth')
@Controller('eleves')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ElevesController {
  constructor(private service: ElevesService) {}

  @Get()
  @Roles(...PERSONNEL_ROLES)
  findAll(@Query() query: ListElevesDto) {
    return this.service.findAll(query);
  }

  @Post()
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  create(@Body() dto: CreateEleveDto) {
    return this.service.create(dto);
  }

  @Get(':id/releve')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT, Role.SURVEILLANT)
  releve(@Param('id') id: string, @Query('periodeId') periodeId?: string) {
    return this.service.releve(id, periodeId);
  }

  @Get(':id/certificat')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT)
  certificat(@Param('id') id: string) {
    return this.service.certificat(id);
  }

  @Get(':id')
  @Roles(...PERSONNEL_ROLES)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  update(@Param('id') id: string, @Body() dto: UpdateEleveDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/reinscrire')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  reinscrire(@Param('id') id: string, @Body() body: { classeId: string }) {
    return this.service.reinscrire(id, body.classeId);
  }

  @Patch(':id/archive')
  @Roles(Role.ADMIN)
  archive(@Param('id') id: string) {
    return this.service.archive(id);
  }
}
