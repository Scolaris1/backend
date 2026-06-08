import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Genre } from '../../prisma';

export class EnfantLienDto {
  @ApiProperty()
  @IsString()
  eleveId!: string;

  @ApiProperty({ example: 'père' })
  @IsString()
  lienParente!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  estTuteurLegal?: boolean;
}

export class CreateParentDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  nom!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  prenom!: string;

  @ApiProperty({ enum: Genre })
  @IsEnum(Genre)
  genre!: Genre;

  @ApiProperty({ example: '+261 34 10 101 01' })
  @IsString()
  @MinLength(8)
  telephone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  profession?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  adresse?: string;

  @ApiPropertyOptional({ type: [EnfantLienDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EnfantLienDto)
  enfants?: EnfantLienDto[];
}
