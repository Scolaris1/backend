import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateNoteDto {
  @ApiProperty()
  @IsString()
  eleveId!: string;

  @ApiProperty()
  @IsString()
  matiereClasseId!: string;

  @ApiProperty()
  @IsString()
  periodeId!: string;

  @ApiProperty({ example: 14.5, minimum: 0, maximum: 20 })
  @IsNumber()
  @Min(0)
  @Max(20)
  valeur!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  appreciation?: string;
}
