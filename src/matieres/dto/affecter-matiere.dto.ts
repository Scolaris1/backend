import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class AffecterMatiereDto {
  @ApiProperty()
  @IsString()
  matiereId!: string;

  @ApiProperty()
  @IsString()
  classeId!: string;

  @ApiProperty()
  @IsString()
  enseignantId!: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  coefficient?: number;
}
