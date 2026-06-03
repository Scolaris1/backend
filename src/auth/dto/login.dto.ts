import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    example: 'admin@school.com',
    description: "Adresse email de l'utilisateur",
    format: 'email',
  })
  @IsEmail({}, { message: 'Email invalide' })
  email!: string;

  @ApiProperty({
    example: 'Admin1234!',
    description: 'Mot de passe (minimum 6 caractères)',
    minLength: 6,
    format: 'password',
  })
  @IsString()
  @MinLength(6, { message: 'Mot de passe trop court' })
  password!: string;
}
