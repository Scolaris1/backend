import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateAnneeScolaireDto {
  @ApiProperty({ example: '2025-2026' })
  @IsString()
  libelle!: string;

  @ApiProperty({ example: '2025-09-01' })
  @IsDateString()
  dateDebut!: string;

  @ApiProperty({ example: '2026-06-30' })
  @IsDateString()
  dateFin!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  estActive?: boolean;
}
