import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class ResendInvitationDto {
  @ApiProperty({ example: 'prof@school.com' })
  @IsEmail({}, { message: 'Email invalide' })
  email!: string;
}
