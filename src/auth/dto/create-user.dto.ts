import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsString, MinLength } from 'class-validator';
import { Role } from '../../prisma';

export class CreateUserDto {
  @ApiProperty({ example: 'enseignant@school.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Password123!' })
  @IsString()
  @MinLength(6)
  password!: string;

  @ApiProperty({
    enum: Role,
    example: Role.ENSEIGNANT,
    description: "Rôle de l'utilisateur dans le système",
  })
  @IsEnum(Role)
  role!: Role;
}
