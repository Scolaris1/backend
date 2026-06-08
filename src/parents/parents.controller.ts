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
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '../prisma';
import { PaginationDto } from '../common/dto/pagination.dto';
import { STAFF_ROLES } from '../common/constants/roles.constants';
import { ParentsService } from './parents.service';
import { CreateParentDto } from './dto/create-parent.dto';
import { UpdateParentDto } from './dto/update-parent.dto';

@ApiTags('👨‍👩‍👧 Parents')
@ApiBearerAuth('JWT-auth')
@Controller('parents')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ParentsController {
  constructor(private service: ParentsService) {}

  @Get()
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT, Role.SURVEILLANT)
  findAll(@Query() query: PaginationDto) {
    return this.service.findAll(query);
  }

  @Get('me')
  @Roles(Role.PARENT)
  me(@CurrentUser() user: { id: string }) {
    return this.service.findByUserId(user.id);
  }

  @Get('me/dashboard')
  @Roles(Role.PARENT)
  dashboard(@CurrentUser() user: { id: string }) {
    return this.service.dashboard(user.id);
  }

  @Get(':id')
  @Roles(...STAFF_ROLES, Role.ENSEIGNANT, Role.SURVEILLANT)
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  create(@Body() dto: CreateParentDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  update(@Param('id') id: string, @Body() dto: UpdateParentDto) {
    return this.service.update(id, dto);
  }

  @Post(':id/enfants')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  linkEnfant(
    @Param('id') id: string,
    @Body() body: { eleveId: string; lienParente: string; estTuteurLegal?: boolean },
  ) {
    return this.service.linkEnfant(id, body);
  }

  @Delete(':id/enfants/:eleveId')
  @Roles(Role.ADMIN, Role.SECRETAIRE)
  unlinkEnfant(@Param('id') id: string, @Param('eleveId') eleveId: string) {
    return this.service.unlinkEnfant(id, eleveId);
  }

  @Patch(':id/deactivate')
  @Roles(Role.ADMIN)
  deactivate(@Param('id') id: string) {
    return this.service.deactivate(id);
  }
}
