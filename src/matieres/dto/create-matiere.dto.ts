import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateMatiereDto {
  @ApiProperty({ example: 'Mathématiques' })
  @IsString()
  nom!: string;

  @ApiProperty({ example: 'MATH' })
  @IsString()
  code!: string;

  @ApiPropertyOptional({ example: '#2563eb' })
  @IsOptional()
  @IsString()
  couleur?: string;
}
