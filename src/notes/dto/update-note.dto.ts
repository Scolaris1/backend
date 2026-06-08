import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateNoteDto {
  @ApiPropertyOptional({ minimum: 0, maximum: 20 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(20)
  valeur?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  appreciation?: string;
}
