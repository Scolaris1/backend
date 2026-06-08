import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateClasseDto {
  @ApiProperty({ example: '6ème A' })
  @IsString()
  nom!: string;

  @ApiPropertyOptional({ default: 40 })
  @IsOptional()
  @IsInt()
  @Min(1)
  capaciteMax?: number;

  @ApiProperty()
  @IsString()
  niveauId!: string;

  @ApiProperty()
  @IsString()
  anneeScolaireId!: string;
}
