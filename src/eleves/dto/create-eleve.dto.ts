import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Genre } from '../../prisma';

export class CreateEleveDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  nom!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  prenom!: string;

  @ApiProperty({ example: '2012-05-15' })
  @IsDateString()
  dateNaissance!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  lieuNaissance?: string;

  @ApiProperty({ enum: Genre })
  @IsEnum(Genre)
  genre!: Genre;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  classeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({ example: 'père' })
  @IsOptional()
  @IsString()
  lienParente?: string;

  @ApiPropertyOptional()
  @IsOptional()
  groupeSanguin?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  allergies?: string;
}
