import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue, JobsOptions } from 'bullmq';
import { EmailJobDto } from './dto/email-job.dto';
import { emailQueueConfig } from '../config/queue.config';
import {
  SendWelcomeEmailDto,
  SendPasswordResetDto,
  SendEmailConfirmationDto,
  SendReservationPendingDto,
  SendReservationConfirmedDto,
  SendReservationCancelledDto,
  SendReservationCompletedDto,
  SendReservationCorruptedDto,
} from '../mail/dto';

@Injectable()
export class QueueService {
  constructor(@InjectQueue('email') private emailQueue: Queue) {}

  private getJobOptions(): JobsOptions {
    return emailQueueConfig;
  }

  private async addEmailJob(jobData: EmailJobDto) {
    const options = this.getJobOptions();
    return this.emailQueue.add('send-email', jobData, options);
  }

  async addWelcomeEmail(data: SendWelcomeEmailDto) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Bienvenido al Sistema de Biblioteca',
      template: './welcome',
      context: { firstName: data.firstName, password: data.password },
      type: 'welcome',
    });
  }

  async addPasswordResetEmail(data: SendPasswordResetDto) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Restablecer su Contraseña',
      template: './password-reset',
      context: { firstName: data.firstName, resetUrl: data.resetUrl },
      type: 'password-reset',
    });
  }

  async addEmailConfirmation(data: SendEmailConfirmationDto) {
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

  async addAccountDeactivation(data: SendEmailConfirmationDto) {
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

  async addReservationPendingEmail(data: SendReservationPendingDto) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Reserva Pendiente - Confirmar en Biblioteca',
      template: './reservation-pending',
      context: data,
      type: 'reservation-pending',
    });
  }

  async addReservationConfirmedEmail(data: SendReservationConfirmedDto) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Recogida de Libro Confirmada',
      template: './reservation-confirmed',
      context: data,
      type: 'reservation-confirmed',
    });
  }

  async addReservationCancelledEmail(data: SendReservationCancelledDto) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Reserva Cancelada',
      template: './reservation-cancelled',
      context: data,
      type: 'reservation-cancelled',
    });
  }

  async addReservationCompletedEmail(data: SendReservationCompletedDto) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Devolución de Libro Completada - ¡Gracias!',
      template: './reservation-completed',
      context: data,
      type: 'reservation-completed',
    });
  }

  async addReservationCorruptedEmail(data: SendReservationCorruptedDto) {
    return this.addEmailJob({
      to: data.email,
      subject: 'Reserva Vencida - Acción Requerida',
      template: './reservation-corrupted',
      context: data,
      type: 'reservation-corrupted',
    });
  }
}
