import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Role } from '../../prisma';

export enum Genre {
  MASCULIN = 'MASCULIN',
  FEMININ = 'FEMININ',
}

export class InviteUserDto {
  @ApiProperty({ example: 'prof.martin@ecole.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ enum: Role, example: Role.ENSEIGNANT })
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({ example: 'Martin' })
  @IsString()
  @MinLength(2)
  nom!: string;

  @ApiProperty({ example: 'Jean' })
  @IsString()
  @MinLength(2)
  prenom!: string;

  @ApiPropertyOptional({ example: '034 12 345 67' })
  @ValidateIf((o: InviteUserDto) => o.role === Role.PARENT)
  @IsString()
  @MinLength(8, { message: 'Le téléphone est requis pour un compte parent' })
  telephone?: string;

  @ApiPropertyOptional({ enum: Genre, example: Genre.MASCULIN })
  @IsOptional()
  @IsEnum(Genre)
  genre?: Genre;
}

export class ResendInviteDto {
  @ApiProperty({ example: 'prof.martin@ecole.com' })
  @IsEmail()
  email!: string;
}
