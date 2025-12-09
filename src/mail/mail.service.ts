import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import * as QRCode from 'qrcode';
import {
  SendWelcomeEmailDto,
  SendPasswordResetDto,
  SendEmailConfirmationDto,
  SendReservationPendingDto,
  SendReservationConfirmedDto,
  SendReservationCancelledDto,
  SendReservationCompletedDto,
  SendReservationCorruptedDto,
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
      subject: 'Bienvenido al Sistema de Biblioteca',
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
      subject: 'Restablecer su Contraseña',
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
      subject: 'Confirmar su Correo Electrónico',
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
      subject: 'Confirmar Desactivación de Cuenta',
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
      subject: 'Reserva Pendiente - Confirmar en Biblioteca',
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

  async sendReservationConfirmed(
    sendReservationConfirmedDto: SendReservationConfirmedDto,
  ): Promise<void> {
    const { email, firstName, bookTitle, bookAuthor, startDate, endDate } =
      sendReservationConfirmedDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Recogida de Libro Confirmada',
      template: './reservation-confirmed',
      context: {
        firstName,
        bookTitle,
        bookAuthor,
        startDate,
        endDate,
      },
    });
  }

  async sendReservationCancelled(
    sendReservationCancelledDto: SendReservationCancelledDto,
  ): Promise<void> {
    const {
      email,
      firstName,
      bookTitle,
      bookAuthor,
      startDate,
      endDate,
      reason,
    } = sendReservationCancelledDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Reserva Cancelada',
      template: './reservation-cancelled',
      context: {
        firstName,
        bookTitle,
        bookAuthor,
        startDate,
        endDate,
        reason,
      },
    });
  }

  async sendReservationCompleted(
    sendReservationCompletedDto: SendReservationCompletedDto,
  ): Promise<void> {
    const { email, firstName, bookTitle, bookAuthor, startDate, endDate } =
      sendReservationCompletedDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Devolución de Libro Completada - ¡Gracias!',
      template: './reservation-completed',
      context: {
        firstName,
        bookTitle,
        bookAuthor,
        startDate,
        endDate,
      },
    });
  }

  async sendReservationCorrupted(
    sendReservationCorruptedDto: SendReservationCorruptedDto,
  ): Promise<void> {
    const { email, firstName, bookTitle, bookAuthor, endDate } =
      sendReservationCorruptedDto;

    await this.mailerService.sendMail({
      to: email,
      subject: 'Reserva Vencida - Acción Requerida',
      template: './reservation-corrupted',
      context: {
        firstName,
        bookTitle,
        bookAuthor,
        endDate,
      },
    });
  }

  async sendEmailFromQueue(emailData: {
    to: string;
    subject: string;
    template: string;
    context: Record<string, any>;
  }): Promise<void> {
    await this.mailerService.sendMail({
      to: emailData.to,
      subject: emailData.subject,
      template: emailData.template,
      context: emailData.context,
    });
  }
}
