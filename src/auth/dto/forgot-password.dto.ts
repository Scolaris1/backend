import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'prof.martin@ecole.com' })
  @IsEmail()
  email!: string;
}
