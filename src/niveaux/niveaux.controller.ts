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
import { NiveauxService } from './niveaux.service';
import { CreateNiveauDto } from './dto/create-niveau.dto';
import { UpdateNiveauDto } from './dto/update-niveau.dto';

@ApiTags('🎓 Niveaux')
@ApiBearerAuth('JWT-auth')
@Controller('niveaux')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NiveauxController {
  constructor(private service: NiveauxService) {}

  @Get()
  @Roles(...PERSONNEL_ROLES)
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT, Role.SURVEILLANT)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.DIRECTION)
  create(@Body() dto: CreateNiveauDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.DIRECTION)
  update(@Param('id') id: string, @Body() dto: UpdateNiveauDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
