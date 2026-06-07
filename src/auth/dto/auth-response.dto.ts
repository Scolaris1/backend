import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../prisma';

export class UserResponseDto {
  @ApiProperty({
    example: 'clx1234abcd5678',
    description: 'Identifiant unique (CUID)',
  })
  id!: string;

  @ApiProperty({ example: 'admin@school.com' })
  email!: string;

  @ApiProperty({
    enum: Role,
    example: Role.ADMIN,
    description: 'Rôle dans le système',
  })
  role!: Role;

  @ApiProperty({ example: 'Admin', required: false })
  nom?: string;

  @ApiProperty({ example: 'Jean', required: false })
  prenom?: string;

  @ApiProperty({
    example: '/dashboard?role=ADMIN',
    description: 'Chemin de redirection frontend selon le rôle',
  })
  redirectTo!: string;
}

export class LoginResponseDto {
  @ApiProperty({
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjbHgxMjM0IiwiZW1haWwiOiJhZG1pbkBzY2hvb2wuY29tIiwicm9sZSI6IkFETUlOIn0.xxx',
    description: 'Token JWT à utiliser dans le header Authorization (Bearer)',
  })
  access_token!: string;

  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;
}
