import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum } from 'class-validator';
import { Role } from '../../prisma';

export class CreateUserDto {
  @ApiProperty({ example: 'enseignant@school.com' })
  @IsEmail({}, { message: 'Email invalide' })
  email!: string;

  @ApiProperty({
    enum: Role,
    example: Role.ENSEIGNANT,
    description: "Rôle de l'utilisateur dans le système",
  })
  @IsEnum(Role)
  role!: Role;
}
