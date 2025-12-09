import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { EmailJobDto } from './dto/email-job.dto';

@Injectable()
export class QueueService {
  constructor(@InjectQueue('email') private emailQueue: Queue) {}

  private async addEmailJob(jobData: EmailJobDto) {
    return this.emailQueue.add('send-email', jobData, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
    });
  }

  async addWelcomeEmail(data: {
    email: string;
    firstName: string;
    password: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Bienvenido al Sistema de Biblioteca',
      template: './welcome',
      context: { firstName: data.firstName, password: data.password },
      type: 'welcome',
    });
  }

  async addPasswordResetEmail(data: {
    email: string;
    firstName: string;
    resetUrl: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Restablecer su Contraseña',
      template: './password-reset',
      context: { firstName: data.firstName, resetUrl: data.resetUrl },
      type: 'password-reset',
    });
  }

  async addEmailConfirmation(data: {
    email: string;
    firstName: string;
    confirmationUrl: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Confirmar su Correo Electrónico',
      template: './email-confirmation',
      context: {
        firstName: data.firstName,
        confirmationUrl: data.confirmationUrl,
      },
      type: 'email-confirmation',
    });
  }

  async addAccountDeactivation(data: {
    email: string;
    firstName: string;
    confirmationUrl: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Confirmar Desactivación de Cuenta',
      template: './account-deactivation',
      context: {
        firstName: data.firstName,
        confirmationUrl: data.confirmationUrl,
      },
      type: 'account-deactivation',
    });
  }

  async addReservationPendingEmail(data: {
    email: string;
    firstName: string;
    bookTitle: string;
    bookAuthor: string;
    startDate: string;
    endDate: string;
    qrCode: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Reserva Pendiente - Confirmar en Biblioteca',
      template: './reservation-pending',
      context: data,
      type: 'reservation-pending',
    });
  }

  async addReservationConfirmedEmail(data: {
    email: string;
    firstName: string;
    bookTitle: string;
    bookAuthor: string;
    startDate: string;
    endDate: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Recogida de Libro Confirmada',
      template: './reservation-confirmed',
      context: data,
      type: 'reservation-confirmed',
    });
  }

  async addReservationCancelledEmail(data: {
    email: string;
    firstName: string;
    bookTitle: string;
    bookAuthor: string;
    startDate: string;
    endDate: string;
    reason: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Reserva Cancelada',
      template: './reservation-cancelled',
      context: data,
      type: 'reservation-cancelled',
    });
  }

  async addReservationCompletedEmail(data: {
    email: string;
    firstName: string;
    bookTitle: string;
    bookAuthor: string;
    startDate: string;
    endDate: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Devolución de Libro Completada - ¡Gracias!',
      template: './reservation-completed',
      context: data,
      type: 'reservation-completed',
    });
  }

  async addReservationCorruptedEmail(data: {
    email: string;
    firstName: string;
    bookTitle: string;
    bookAuthor: string;
    endDate: string;
  }) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Reserva Vencida - Acción Requerida',
      template: './reservation-corrupted',
      context: data,
      type: 'reservation-corrupted',
    });
  }
}
