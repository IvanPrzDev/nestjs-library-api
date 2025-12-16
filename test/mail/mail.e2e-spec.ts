import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import { setupTestApp, cleanupTest } from '../common';
import { MailService } from '../../src/mail/mail.service';
import { MailModule } from '../../src/mail/mail.module';
import { QueueModule } from '../../src/queue/queue.module';
import { EmailJobDto } from '../../src/queue/dto/email-job.dto';

describe('Mail E2E', () => {
  let app: INestApplication;
  let connection: Connection;
  let mailService: MailService;
  let emailQueue: Queue;

  const testEmails = [
    {
      template: './welcome',
      to: 'test@example.com',
      subject: 'Bienvenido al Sistema de Biblioteca',
      context: { firstName: 'Test', password: 'password123' },
    },
    {
      template: './password-reset',
      to: 'reset@example.com',
      subject: 'Restablecer su Contraseña',
      context: { firstName: 'Reset', resetUrl: 'http://test.com/reset' },
    },
    {
      template: './email-confirmation',
      to: 'confirm@example.com',
      subject: 'Confirmar su Correo Electrónico',
      context: {
        firstName: 'Confirm',
        confirmationUrl: 'http://test.com/confirm',
      },
    },
    {
      template: './account-deactivation',
      to: 'deactivate@example.com',
      subject: 'Confirmar Desactivación de Cuenta',
      context: {
        firstName: 'Deactivate',
        confirmationUrl: 'http://test.com/deactivate',
      },
    },
    {
      template: './reservation-pending',
      to: 'pending@example.com',
      subject: 'Reserva Pendiente - Confirmar en Biblioteca',
      context: {
        firstName: 'Pending',
        bookTitle: 'Test Book',
        bookAuthor: 'Test Author',
        startDate: '2024-01-01',
        endDate: '2024-01-15',
        qrCode: 'data:image/png;base64,test',
      },
    },
    {
      template: './reservation-confirmed',
      to: 'confirmed@example.com',
      subject: 'Recogida de Libro Confirmada',
      context: {
        firstName: 'Confirmed',
        bookTitle: 'Test Book',
        bookAuthor: 'Test Author',
        startDate: '2024-01-01',
        endDate: '2024-01-15',
      },
    },
    {
      template: './reservation-cancelled',
      to: 'cancelled@example.com',
      subject: 'Reserva Cancelada',
      context: {
        firstName: 'Cancelled',
        bookTitle: 'Test Book',
        bookAuthor: 'Test Author',
        startDate: '2024-01-01',
        endDate: '2024-01-15',
        reason: 'Test cancellation',
      },
    },
    {
      template: './reservation-completed',
      to: 'completed@example.com',
      subject: 'Devolución de Libro Completada - ¡Gracias!',
      context: {
        firstName: 'Completed',
        bookTitle: 'Test Book',
        bookAuthor: 'Test Author',
        startDate: '2024-01-01',
        endDate: '2024-01-15',
      },
    },
    {
      template: './reservation-corrupted',
      to: 'corrupted@example.com',
      subject: 'Reserva Vencida - Acción Requerida',
      context: {
        firstName: 'Corrupted',
        bookTitle: 'Test Book',
        bookAuthor: 'Test Author',
        endDate: '2024-01-15',
      },
    },
  ];

  beforeAll(async () => {
    const { app: testApp, connection: testConnection } = await setupTestApp([
      MailModule,
      QueueModule,
    ]);
    app = testApp;
    connection = testConnection;
    mailService = app.get<MailService>(MailService);
    emailQueue = app.get<Queue>(getQueueToken('email'));

    await emailQueue.pause();
  }, 30000);

  beforeEach(async () => {
    await emailQueue.drain();
    await emailQueue.clean(0, 1000, 'completed');
    await emailQueue.clean(0, 1000, 'failed');

    for (const emailData of testEmails) {
      await emailQueue.add('send-email', emailData);
    }
  });

  afterAll(async () => {
    await emailQueue.resume();
    await cleanupTest(app, connection);
  }, 15000);

  describe('Email Queue Processing', () => {
    it('should read and process welcome from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);

      const welcomeJob = jobs.find((job) => job.data.template === './welcome');

      expect(welcomeJob).toBeDefined();
      expect(welcomeJob.data.to).toBe('test@example.com');
      expect(welcomeJob.data.subject).toBe(
        'Bienvenido al Sistema de Biblioteca',
      );

      await mailService.sendEmailFromQueue(welcomeJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process reset pass from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const resetJob = jobs.find(
        (job) => job.data.template === './password-reset',
      );

      expect(resetJob).toBeDefined();
      expect(resetJob.data.to).toBe('reset@example.com');
      expect(resetJob.data.subject).toBe('Restablecer su Contraseña');

      await mailService.sendEmailFromQueue(resetJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process email confirm from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const confirmJob = jobs.find(
        (job) => job.data.template === './email-confirmation',
      );

      expect(confirmJob).toBeDefined();
      expect(confirmJob.data.to).toBe('confirm@example.com');
      expect(confirmJob.data.subject).toBe('Confirmar su Correo Electrónico');

      await mailService.sendEmailFromQueue(confirmJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process deactivation from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const deactivateJob = jobs.find(
        (job) => job.data.template === './account-deactivation',
      );

      expect(deactivateJob).toBeDefined();
      expect(deactivateJob.data.to).toBe('deactivate@example.com');
      expect(deactivateJob.data.subject).toBe(
        'Confirmar Desactivación de Cuenta',
      );

      await mailService.sendEmailFromQueue(deactivateJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process pending from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const pendingJob = jobs.find(
        (job) => job.data.template === './reservation-pending',
      );

      expect(pendingJob).toBeDefined();
      expect(pendingJob.data.to).toBe('pending@example.com');
      expect(pendingJob.data.subject).toBe(
        'Reserva Pendiente - Confirmar en Biblioteca',
      );
      expect(pendingJob.data.context.qrCode).toBe('data:image/png;base64,test');

      await mailService.sendEmailFromQueue(pendingJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process confirmed from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const confirmedJob = jobs.find(
        (job) => job.data.template === './reservation-confirmed',
      );

      expect(confirmedJob).toBeDefined();
      expect(confirmedJob.data.to).toBe('confirmed@example.com');
      expect(confirmedJob.data.subject).toBe('Recogida de Libro Confirmada');

      await mailService.sendEmailFromQueue(confirmedJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process cancelled from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const cancelledJob = jobs.find(
        (job) => job.data.template === './reservation-cancelled',
      );

      expect(cancelledJob).toBeDefined();
      expect(cancelledJob.data.to).toBe('cancelled@example.com');
      expect(cancelledJob.data.subject).toBe('Reserva Cancelada');
      expect(cancelledJob.data.context.reason).toBe('Test cancellation');

      await mailService.sendEmailFromQueue(cancelledJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process completed from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const completedJob = jobs.find(
        (job) => job.data.template === './reservation-completed',
      );

      expect(completedJob).toBeDefined();
      expect(completedJob.data.to).toBe('completed@example.com');
      expect(completedJob.data.subject).toBe(
        'Devolución de Libro Completada - ¡Gracias!',
      );

      await mailService.sendEmailFromQueue(completedJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should read and process corrupted from queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);
      const corruptedJob = jobs.find(
        (job) => job.data.template === './reservation-corrupted',
      );

      expect(corruptedJob).toBeDefined();
      expect(corruptedJob.data.to).toBe('corrupted@example.com');
      expect(corruptedJob.data.subject).toBe(
        'Reserva Vencida - Acción Requerida',
      );

      await mailService.sendEmailFromQueue(corruptedJob.data as EmailJobDto);

      const remainingJobs = await emailQueue.getJobs(['waiting']);
      expect(remainingJobs.length).toBe(testEmails.length);
    });

    it('should be initialized in queue', async () => {
      const jobs = await emailQueue.getJobs(['waiting']);

      expect(jobs.length).toBe(testEmails.length);

      const templates = jobs.map((job) => job.data.template);
      const expectedTemplates = testEmails.map((email) => email.template);

      expectedTemplates.forEach((template) => {
        expect(templates).toContain(template);
      });
    });
  });

  describe('QR Code', () => {
    it('should generate QR code for reservation data', async () => {
      const qrData = {
        reservationId: '507f1f77bcf86cd799439011',
        bookId: '507f1f77bcf86cd799439012',
        userId: '507f1f77bcf86cd799439013',
      };

      const qrCode = await mailService.generateQRCode(qrData);

      expect(qrCode).toMatch(/^data:image\/png;base64,/);
      expect(qrCode.length).toBeGreaterThan(100);
    });
  });

  describe('Basic email sending', () => {
    it('should send basic email without template', async () => {
      const emailData = {
        to: 'basic@example.com',
        subject: 'Basic Test Email',
        text: 'This is a basic test email',
        firstName: 'Basic',
        password: 'password123',
      };

      await mailService.sendEmail(emailData);

      expect(true).toBe(true);
    });
  });
});
