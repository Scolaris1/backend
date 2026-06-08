import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';

export class CreateNiveauDto {
  @ApiProperty({ example: '6ème' })
  @IsString()
  nom!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(0)
  ordre!: number;
}
