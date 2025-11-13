import { IsEmail, IsString, IsNotEmpty } from 'class-validator';

export class SendEmailConfirmationDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  confirmationUrl: string;
}
