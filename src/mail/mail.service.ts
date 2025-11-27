import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import * as QRCode from 'qrcode';
import {
  SendWelcomeEmailDto,
  SendPasswordResetDto,
  SendEmailConfirmationDto,
  SendReservationPendingDto,
  DefaultEmailDto,
} from './dto';

@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  async sendWelcomeEmail(
    sendWelcomeEmailDto: SendWelcomeEmailDto,
  ): Promise<void> {
    const { email, firstName, password } = sendWelcomeEmailDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Welcome to Library System',
      template: './welcome',
      context: {
        firstName,
        password,
      },
    });
  }

  async sendPasswordReset(
    sendPasswordResetDto: SendPasswordResetDto,
  ): Promise<void> {
    const { email, firstName, resetUrl } = sendPasswordResetDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Reset Your Password',
      template: './password-reset',
      context: {
        firstName,
        resetUrl,
      },
    });
  }

  async sendEmailConfirmation(
    sendEmailConfirmationDto: SendEmailConfirmationDto,
  ): Promise<void> {
    const { email, firstName, confirmationUrl } = sendEmailConfirmationDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Confirm Your Email',
      template: './email-confirmation',
      context: {
        firstName,
        confirmationUrl,
      },
    });
  }

  async sendAccountDeactivation(
    sendEmailConfirmationDto: SendEmailConfirmationDto,
  ): Promise<void> {
    const { email, firstName, confirmationUrl } = sendEmailConfirmationDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Confirm Account Deactivation',
      template: './account-deactivation',
      context: {
        firstName,
        confirmationUrl,
      },
    });
  }

  async sendEmail(defaultEmailDto: DefaultEmailDto): Promise<void> {
    const { to, subject, text } = defaultEmailDto;
    await this.mailerService.sendMail({
      to,
      subject,
      text,
    });
  }

  async generateQRCode(data: {
    reservationId: string;
    bookId: string;
    userId: string;
  }): Promise<string> {
    const qrData = JSON.stringify({
      reservationId: data.reservationId,
      bookId: data.bookId,
      userId: data.userId,
      timestamp: new Date().toISOString(),
      type: 'LIBRARY_RESERVATION',
    });

    return await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'M',
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
      width: 256,
    });
  }

  async sendReservationPending(
    sendReservationPendingDto: SendReservationPendingDto,
  ): Promise<void> {
    const {
      email,
      firstName,
      bookTitle,
      bookAuthor,
      startDate,
      endDate,
      qrCode,
    } = sendReservationPendingDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Reservation Pending - Confirm in Library',
      template: './reservation-pending',
      context: {
        firstName,
        bookTitle,
        bookAuthor,
        startDate,
        endDate,
        qrCode,
      },
    });
  }
}
