import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MailService } from './mail.service';
import {
  SendWelcomeEmailDto,
  SendPasswordResetDto,
  SendEmailConfirmationDto,
} from './dto';

@ApiTags('mail')
@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @Post('send-welcome')
  async sendWelcomeEmail(
    @Body() sendWelcomeEmailDto: SendWelcomeEmailDto,
  ): Promise<{ message: string }> {
    await this.mailService.sendWelcomeEmail(sendWelcomeEmailDto);
    return { message: 'Welcome email sent successfully' };
  }

  @Post('send-password-reset')
  async sendPasswordReset(
    @Body() sendPasswordResetDto: SendPasswordResetDto,
  ): Promise<{ message: string }> {
    await this.mailService.sendPasswordReset(sendPasswordResetDto);
    return { message: 'Password reset email sent successfully' };
  }

  @Post('send-email-confirmation')
  async sendEmailConfirmation(
    @Body() sendEmailConfirmationDto: SendEmailConfirmationDto,
  ): Promise<{ message: string }> {
    await this.mailService.sendEmailConfirmation(sendEmailConfirmationDto);
    return { message: 'Email confirmation sent successfully' };
  }
}
