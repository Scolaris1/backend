import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Genre } from '../../prisma';

export class CreateEnseignantDto {
  @ApiProperty({ example: 'paul.randria@school.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Randria' })
  @IsString()
  @MinLength(2)
  nom!: string;

  @ApiProperty({ example: 'Paul' })
  @IsString()
  @MinLength(2)
  prenom!: string;

  @ApiProperty({ enum: Genre })
  @IsEnum(Genre)
  genre!: Genre;

  @ApiPropertyOptional({ example: '+261 34 11 111 11' })
  @IsOptional()
  @IsString()
  telephone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  adresse?: string;
}
