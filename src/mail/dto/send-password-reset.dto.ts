import { IsEmail, IsString, IsNotEmpty } from 'class-validator';

export class SendPasswordResetDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  resetUrl: string;
}
