import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MinLength } from 'class-validator';

export class ActivateDto {
  @ApiProperty({ description: "Token reçu par email (query ?token=)" })
  @IsString()
  token!: string;

  @ApiProperty({ example: 'MonMotDePasse1!' })
  @IsString()
  @MinLength(8, { message: 'Minimum 8 caractères' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Le mot de passe doit contenir une majuscule, une minuscule et un chiffre',
  })
  password!: string;

  @ApiProperty({ example: 'MonMotDePasse1!' })
  @IsString()
  confirmPassword!: string;
}
