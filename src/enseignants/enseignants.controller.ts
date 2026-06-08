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
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '../prisma';
import { PaginationDto } from '../common/dto/pagination.dto';
import { STAFF_ROLES } from '../common/constants/roles.constants';
import { EnseignantsService } from './enseignants.service';
import { CreateEnseignantDto } from './dto/create-enseignant.dto';
import { UpdateEnseignantDto } from './dto/update-enseignant.dto';

@ApiTags('👨‍🏫 Enseignants')
@ApiBearerAuth('JWT-auth')
@Controller('enseignants')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EnseignantsController {
  constructor(private service: EnseignantsService) {}

  @Get()
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT, Role.SURVEILLANT)
  findAll(@Query() query: PaginationDto) {
    return this.service.findAll(query);
  }

  @Get('me')
  @Roles(Role.ENSEIGNANT)
  me(@CurrentUser() user: { id: string }) {
    return this.service.findByUserId(user.id);
  }

  @Get('me/classes')
  @Roles(Role.ENSEIGNANT)
  myClasses(@CurrentUser() user: { id: string }) {
    return this.service.myClasses(user.id);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  create(@Body() dto: CreateEnseignantDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  update(@Param('id') id: string, @Body() dto: UpdateEnseignantDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/deactivate')
  @Roles(Role.ADMIN)
  deactivate(@Param('id') id: string) {
    return this.service.deactivate(id);
  }

  @Patch(':id/reactivate')
  @Roles(Role.ADMIN)
  reactivate(@Param('id') id: string) {
    return this.service.reactivate(id);
  }
}
