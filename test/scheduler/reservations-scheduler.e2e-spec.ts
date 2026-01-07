import { INestApplication, HttpStatus } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import { setupTestApp, cleanupTest, waitForQueueToComplete } from '../common';
import { UsersService } from '../../src/users/users.service';
import { BooksService } from '../../src/books/books.service';
import { ReservationsService } from '../../src/reservations/reservations.service';
import { ReservationsSchedulerService } from '../../src/scheduler/reservations-scheduler.service';
import { ReservationsModule } from '../../src/reservations/reservations.module';
import { AuthModule } from '../../src/auth/auth.module';
import { UsersModule } from '../../src/users/users.module';
import { BooksModule } from '../../src/books/books.module';
import { SchedulerModule } from '../../src/scheduler/scheduler.module';
import { User } from '../../src/users/entities/user.entity';

describe('Reservations Scheduler E2E', () => {
  let app: INestApplication;
  let userToken: string;
  let connection: Connection;
  let mockSendMail: jest.MockedFunction<any>;
  let usersService: UsersService;
  let booksService: BooksService;
  let reservationsService: ReservationsService;
  let schedulerService: ReservationsSchedulerService;
  let testUser: User;
  let testBookId: string;
  let testBook2Id: string;

  async function getAllQueueMessages() {
    try {
      const emailQueue = app.get<Queue>(getQueueToken('email'));
      const completed = await emailQueue.getCompleted();
      return completed.map((job) => ({
        id: job.id,
        data: job.data,
        returnvalue: job.returnvalue,
        processedOn: job.processedOn,
        finishedOn: job.finishedOn,
      }));
    } catch (error) {
      console.warn('Could not access queue messages:', error.message);
      return [];
    }
  }

  beforeAll(async () => {
    const {
      app: testApp,
      connection: testConnection,
      mockSendMail: mockMail,
    } = await setupTestApp([
      ReservationsModule,
      UsersModule,
      BooksModule,
      AuthModule,
      SchedulerModule,
    ]);
    app = testApp;
    connection = testConnection;
    mockSendMail = mockMail;
    usersService = app.get<UsersService>(UsersService);
    booksService = app.get<BooksService>(BooksService);
    reservationsService = app.get<ReservationsService>(ReservationsService);
    schedulerService = app.get<ReservationsSchedulerService>(
      ReservationsSchedulerService,
    );

    testUser = await usersService.createUser({
      email: 'testuser@test.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User',
    });

    const loginResponse = await request(
      app.getHttpServer() as import('http').Server,
    )
      .post('/auth/login')
      .send({
        email: 'testuser@test.com',
        password: 'password123',
      })
      .expect(HttpStatus.CREATED);

    userToken = loginResponse.body.accessToken;

    const testBook = await booksService.createBook({
      title: 'Test Book 1',
      author: 'Test Author 1',
      isbn: '1234567890123',
      publishedYear: 2023,
      available: true,
    });
    testBookId = testBook.id;

    const testBook2 = await booksService.createBook({
      title: 'Test Book 2',
      author: 'Test Author 2',
      isbn: '1234567890124',
      publishedYear: 2023,
      available: true,
    });
    testBook2Id = testBook2.id;
  });

  afterAll(async () => {
    const queueMessages = await getAllQueueMessages();

    const cancellationMessages = queueMessages.filter(
      (msg) => msg.data?.template === './reservation-cancelled',
    );
    const corruptionMessages = queueMessages.filter(
      (msg) => msg.data?.template === './reservation-corrupted',
    );

    expect(cancellationMessages.length).toBe(2);
    expect(corruptionMessages.length).toBe(2);

    await cleanupTest(app, connection);
  });

  describe('Automatic cancellation of expired pending reservations', () => {
    let pendingReservationId: string;

    beforeEach(async () => {
      mockSendMail.mockClear();

      const oldStartDate = new Date();
      oldStartDate.setDate(oldStartDate.getDate() - 1);
      oldStartDate.setHours(12, 0, 0, 0);

      const pendingReservation = {
        userId: testUser.id,
        bookId: testBookId,
        startDate: oldStartDate,
        endDate: new Date('2024-12-15'),
        status: 'PENDING',
      };

      const result = await connection
        .collection('reservations')
        .insertOne(pendingReservation);
      pendingReservationId = result.insertedId.toString();
    });

    it('should cancel PENDING reservations after startDate day ends', async () => {
      await reservationsService.cancelExpiredPending();

      const updatedReservation = await connection
        .collection('reservations')
        .findOne({ _id: new Types.ObjectId(pendingReservationId) });

      expect(updatedReservation.status).toBe('CANCELLED');

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Reserva Cancelada',
          template: './reservation-cancelled',
          context: expect.objectContaining({
            reason:
              'Cancelación automática. No se recogió el libro durante el día de la reserva.',
          }),
        }),
      );
    });
  });

  describe('Automatic corruption reservations', () => {
    let confirmedReservationId: string;

    beforeEach(async () => {
      mockSendMail.mockClear();

      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const confirmedReservation = {
        userId: testUser.id,
        bookId: testBookId,
        startDate: new Date('2024-11-01'),
        endDate: pastDate,
        status: 'CONFIRMED',
      };

      const result = await connection
        .collection('reservations')
        .insertOne(confirmedReservation);
      confirmedReservationId = result.insertedId.toString();
    });

    it('should change CONFIRMED reservations to CORRUPTED 24h afterAll', async () => {
      await reservationsService.corruptOverdueConfirmed();

      const updatedReservation = await connection
        .collection('reservations')
        .findOne({ _id: new Types.ObjectId(confirmedReservationId) });

      expect(updatedReservation.status).toBe('CORRUPTED');

      const updatedBook = await booksService.findBookById(testBookId);
      expect(updatedBook.available).toBe(false);
      expect(updatedBook.availabilityReason).toContain('Libro retenido');

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Reserva Vencida - Acción Requerida',
          template: './reservation-corrupted',
        }),
      );
    });
  });

  describe('Blocking users with corrupted reservations', () => {
    beforeEach(async () => {
      const corruptedReservation = {
        userId: testUser.id,
        bookId: testBookId,
        startDate: new Date('2024-11-01'),
        endDate: new Date('2024-11-15'),
        status: 'CORRUPTED',
      };

      await connection
        .collection('reservations')
        .insertOne(corruptedReservation);
    });

    it('should prevent user with CORRUPTED reservation from creating new reservations', async () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookId: testBook2Id,
          startDate: '2024-12-10',
          endDate: '2024-12-20',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'corrupted reservations that must be resolved first',
          );
        });
    });
  });

  describe('Complete scheduler flow simulation', () => {
    it('should execute complete scheduler workflow', async () => {
      mockSendMail.mockClear();

      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 2);

      const expiredPendingReservation = {
        userId: testUser.id,
        bookId: testBookId,
        startDate: new Date('2024-12-01'),
        endDate: new Date('2024-12-15'),
        status: 'PENDING',
        createdAt: oldDate,
        updatedAt: oldDate,
      };

      const pendingResult = await connection
        .collection('reservations')
        .insertOne(expiredPendingReservation);
      const pendingReservationId = pendingResult.insertedId.toString();

      const pastEndDate = new Date();
      pastEndDate.setDate(pastEndDate.getDate() - 1);

      const overdueConfirmedReservation = {
        userId: testUser.id,
        bookId: testBook2Id,
        startDate: new Date('2024-11-01'),
        endDate: pastEndDate,
        status: 'CONFIRMED',
      };

      const confirmedResult = await connection
        .collection('reservations')
        .insertOne(overdueConfirmedReservation);
      const confirmedReservationId = confirmedResult.insertedId.toString();

      await schedulerService.handleExpiredPendingReservations();
      await schedulerService.handleOverdueConfirmedReservations();

      const cancelledReservation = await connection
        .collection('reservations')
        .findOne({ _id: new Types.ObjectId(pendingReservationId) });
      expect(cancelledReservation.status).toBe('CANCELLED');

      const corruptedReservation = await connection
        .collection('reservations')
        .findOne({ _id: new Types.ObjectId(confirmedReservationId) });
      expect(corruptedReservation.status).toBe('CORRUPTED');

      const updatedBook = await booksService.findBookById(testBook2Id);
      expect(updatedBook.available).toBe(false);

      const thirdBook = await booksService.createBook({
        title: 'Test Book 3',
        author: 'Test Author 3',
        isbn: '1234567890125',
        publishedYear: 2023,
        available: true,
      });

      return request(app.getHttpServer() as import('http').Server)
        .post('/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookId: thirdBook.id,
          startDate: '2024-12-10',
          endDate: '2024-12-20',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'corrupted reservations that must be resolved first',
          );
        });
    });
  });
});
