import {
  Body,
  Controller,
  Delete,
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
import { ClassesService } from './classes.service';
import { CreateClasseDto } from './dto/create-classe.dto';
import { ListClassesDto } from './dto/list-classes.dto';
import { UpdateClasseDto } from './dto/update-classe.dto';

@ApiTags('🏫 Classes')
@ApiBearerAuth('JWT-auth')
@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClassesController {
  constructor(private service: ClassesService) {}

  @Get()
  @Roles(...PERSONNEL_ROLES)
  findAll(@Query() query: ListClassesDto) {
    return this.service.findAll(query);
  }

  @Get(':id/stats')
  @Roles(Role.ADMIN, Role.DIRECTION, Role.ENSEIGNANT)
  stats(@Param('id') id: string) {
    return this.service.getStats(id);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT, Role.SURVEILLANT)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(...STAFF_ROLES)
  create(@Body() dto: CreateClasseDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles(...STAFF_ROLES)
  update(@Param('id') id: string, @Body() dto: UpdateClasseDto) {
    return this.service.update(id, dto);
  }

  @Post(':id/eleves/:eleveId')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  assignEleve(@Param('id') id: string, @Param('eleveId') eleveId: string) {
    return this.service.assignEleve(id, eleveId);
  }

  @Delete(':id/eleves/:eleveId')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  removeEleve(@Param('id') id: string, @Param('eleveId') eleveId: string) {
    return this.service.removeEleve(id, eleveId);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
