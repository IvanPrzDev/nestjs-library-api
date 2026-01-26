import { INestApplication, HttpStatus } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import request from 'supertest';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

import {
  setupTestApp,
  cleanupTest,
  setupTestAuth,
  waitForQueueToComplete,
} from '../common';
import { UsersService } from '../../src/users/users.service';
import { BooksService } from '../../src/books/books.service';
import { ReservationsModule } from '../../src/reservations/reservations.module';
import { AuthModule } from '../../src/auth/auth.module';
import { UsersModule } from '../../src/users/users.module';
import { BooksModule } from '../../src/books/books.module';
import { User } from '../../src/users/entities/user.entity';

describe('Reservations E2E - Complete functionality', () => {
  let app: INestApplication;
  let adminToken: string;
  let userToken: string;
  let connection: Connection;
  let mockSendMail: jest.MockedFunction<any>;
  let usersService: UsersService;
  let booksService: BooksService;
  let createdReservationId: string;
  let userReservationId: string;
  let testUserId: string;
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
    ]);
    app = testApp;
    connection = testConnection;
    mockSendMail = mockMail;
    usersService = app.get<UsersService>(UsersService);
    booksService = app.get<BooksService>(BooksService);
    adminToken = await setupTestAuth(app, usersService);

    testUser = await usersService.createUser({
      email: 'regularuser@test.com',
      password: 'password123',
      firstName: 'Regular',
      lastName: 'User',
    });

    const loginResponse = await request(
      app.getHttpServer() as import('http').Server,
    )
      .post('/auth/login')
      .send({
        email: 'regularuser@test.com',
        password: 'password123',
      });
    userToken = loginResponse.body.accessToken;

    const testUserEntity = await usersService.createUser({
      email: 'testuser@reservation.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User',
    });
    testUserId = (testUserEntity._id as Types.ObjectId).toHexString();

    const testBook = await booksService.createBook({
      title: 'Test Book for Reservations',
      author: 'Test Author',
      isbn: '978-1-11-111111-1',
    });
    testBookId = (testBook._id as Types.ObjectId).toHexString();

    const testBook2 = await booksService.createBook({
      title: 'Second Test Book',
      author: 'Test Author',
      isbn: '978-2-22-222222-2',
    });
    testBook2Id = (testBook2._id as Types.ObjectId).toHexString();

    const reservationData = {
      userId: testUserId,
      bookId: testBookId,
      startDate: new Date('2024-01-15'),
      endDate: new Date('2024-01-30'),
    };

    const reservationResult = await connection
      .collection('reservations')
      .insertOne(reservationData);
    createdReservationId = reservationResult.insertedId.toString();

    const userReservationData = {
      userId: (testUser._id as Types.ObjectId).toHexString(),
      bookId: testBookId,
      startDate: new Date('2024-03-01'),
      endDate: new Date('2024-03-15'),
    };

    const userReservationResult = await connection
      .collection('reservations')
      .insertOne(userReservationData);
    userReservationId = userReservationResult.insertedId.toString();
  }, 30000);

  beforeEach(() => {
    mockSendMail.mockClear();
  });

  afterAll(async () => {
    const queueMessages = await getAllQueueMessages();

    const confirmationMessages = queueMessages.filter(
      (msg) => msg.data?.template === './reservation-confirmed',
    );
    const cancellationMessages = queueMessages.filter(
      (msg) => msg.data?.template === './reservation-cancelled',
    );
    const completionMessages = queueMessages.filter(
      (msg) => msg.data?.template === './reservation-completed',
    );

    expect(confirmationMessages.length).toBe(1);
    expect(cancellationMessages.length).toBe(4);
    expect(completionMessages.length).toBe(1);

    await cleanupTest(app, connection);
  }, 15000);

  describe('/admin/reservations (GET) - Get all reservations', () => {
    it('should get list with reservations', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('_id');
          expect(res.body[0]).toHaveProperty('userId');
          expect(res.body[0]).toHaveProperty('bookId');
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations')
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/admin/reservations/:id (GET) - Get reservation by ID', () => {
    it('should get reservation by ID successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/admin/reservations/${createdReservationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body._id).toBe(createdReservationId);
          expect(res.body.userId).toBe(testUserId);
          expect(res.body.bookId).toBe(testBookId);
        });
    });

    it('should fail with invalid ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations/invalid-id-123')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
          expect(res.body.message).toContain('Invalid ID format');
        });
    });

    it('should fail with non-existent ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.NOT_FOUND);
          expect(res.body.message).toContain('Reservation not found');
        });
    });
  });

  describe('/admin/reservations/user/:userId (GET) - Get reservations by user', () => {
    it('should get list with one reservation for test user', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/admin/reservations/user/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBe(1);
          expect(res.body[0].userId).toBe(testUserId);
        });
    });

    it('should fail with invalid user ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations/user/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain('Invalid user ID format');
        });
    });
  });

  describe('/admin/reservations/book/:bookId (GET) - Get reservations by book', () => {
    it('should get list with reservations for test book', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/admin/reservations/book/${testBookId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0].bookId).toBe(testBookId);
        });
    });

    it('should fail with invalid book ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations/book/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain('Invalid ID format');
        });
    });

    it('should fail with non-existent book ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations/book/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Book not found');
        });
    });
  });

  describe('/admin/reservations/:id (PATCH) - Update reservation', () => {
    it('should update reservation successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/reservations/${createdReservationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          startDate: '2024-02-01',
          endDate: '2024-02-15',
        })
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body._id).toBe(createdReservationId);
          expect(res.body.userId).toBe(testUserId);
          expect(res.body.bookId).toBe(testBookId);
        });
    });

    it('should fail with non-existent reservation', () => {
      return request(app.getHttpServer() as import('http').Server)
        .patch('/admin/reservations/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          startDate: '2024-02-01',
          endDate: '2024-02-15',
        })
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Reservation not found');
        });
    });
  });

  describe('/admin/reservations/:id (DELETE) - Remove reservation', () => {
    it('should remove reservation successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .delete(`/admin/reservations/${createdReservationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.NO_CONTENT);
    });

    it('should fail when trying to remove already deleted reservation', () => {
      return request(app.getHttpServer() as import('http').Server)
        .delete(`/admin/reservations/${createdReservationId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Reservation not found');
        });
    });

    it('should fail with invalid ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .delete('/admin/reservations/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/reservations (GET) - Get all user reservations', () => {
    it('should get reservations for authenticated user', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('_id');
          expect(res.body[0]).toHaveProperty('userId');
          expect(res.body[0]).toHaveProperty('bookId');

          res.body.forEach((reservation: any) => {
            expect(reservation.userId).toBe(
              (testUser._id as Types.ObjectId).toHexString(),
            );
          });
        });
    });

    it('should return empty array if user has no reservations', async () => {
      await usersService.createUser({
        email: 'noreservations@test.com',
        password: 'password123',
        firstName: 'No',
        lastName: 'Reservations',
      });

      const loginResponse = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/auth/login')
        .send({
          email: 'noreservations@test.com',
          password: 'password123',
        });

      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations')
        .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBe(0);
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations')
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should fail with admin role trying to access user endpoint', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe('/reservations/:id (GET) - Get specific user reservation', () => {
    it('should get own reservation by ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/${userReservationId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body._id).toBe(userReservationId);
          expect(res.body.userId).toBe(
            (testUser._id as Types.ObjectId).toHexString(),
          );
          expect(res.body.bookId).toBe(testBookId);
        });
    });

    it('should fail when accessing other user reservation', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/${createdReservationId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Reservation not found');
        });
    });

    it('should fail with invalid reservation ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations/invalid-id')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain('Invalid ID format');
        });
    });

    it('should fail with non-existent reservation ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Reservation not found');
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/${userReservationId}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/reservations/book/:bookId (GET) - Get user reservations by book', () => {
    it('should get user reservations for specific book', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/book/${testBookId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0].bookId).toBe(testBookId);
          expect(res.body[0].userId).toBe(
            (testUser._id as Types.ObjectId).toHexString(),
          );
        });
    });

    it('should return empty array if user has no reservations for book', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/book/${testBook2Id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBe(0);
        });
    });

    it('should fail with non-existent book ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations/book/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Book not found');
        });
    });

    it('should fail with invalid book ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations/book/invalid-id')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain('Invalid ID format');
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/book/${testBookId}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/reservations/availability/:bookId (GET) - Get book availability', () => {
    it('should get unavailable dates for book with reservations', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/availability/${testBookId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          if (res.body.length > 0) {
            expect(res.body[0]).toHaveProperty('startDate');
            expect(res.body[0]).toHaveProperty('endDate');
            expect(res.body[0]).toHaveProperty('status');
            expect(['PENDING', 'CONFIRMED']).toContain(res.body[0].status);
          }
        });
    });

    it('should return empty array for book with no reservations', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/availability/${testBook2Id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBe(0);
        });
    });

    it('should fail with invalid book ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations/availability/invalid-id')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain('Invalid ID format');
        });
    });

    it('should fail with non-existent book ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/reservations/availability/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Book not found');
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/reservations/availability/${testBookId}`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('Security tests', () => {
    it('should not allow user to access admin endpoints', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe('/admin/reservations/confirm-qr (POST) - Confirm reservation with QR', () => {
    let pendingReservationId: string;

    beforeEach(async () => {
      const pendingReservation = {
        userId: testUserId,
        bookId: testBookId,
        startDate: new Date('2024-06-01'),
        endDate: new Date('2024-06-15'),
        status: 'PENDING',
      };

      const result = await connection
        .collection('reservations')
        .insertOne(pendingReservation);
      pendingReservationId = result.insertedId.toString();
    });

    it('should confirm reservation with valid QR code', async () => {
      const qrData = pendingReservationId;

      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/admin/reservations/confirm-qr')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ qrData })
        .expect(HttpStatus.OK);

      expect(response.body.status).toBe('CONFIRMED');

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Recogida de Libro Confirmada',
          template: './reservation-confirmed',
        }),
      );
    });

    it('should fail with invalid QR data', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/reservations/confirm-qr')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ qrData: 'invalid-qr-data' })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail when reservation is already confirmed', async () => {
      await connection
        .collection('reservations')
        .updateOne(
          { _id: new Types.ObjectId(pendingReservationId) },
          { $set: { status: 'CONFIRMED' } },
        );

      const qrData = pendingReservationId;

      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/reservations/confirm-qr')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ qrData })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'Only PENDING reservations can be confirmed',
          );
        });
    });
  });

  describe('/admin/reservations/:id/cancel (PATCH) - Cancel reservation', () => {
    let cancelableReservationId: string;

    beforeEach(async () => {
      const reservation = {
        userId: testUserId,
        bookId: testBookId,
        startDate: new Date('2024-07-01'),
        endDate: new Date('2024-07-15'),
        status: 'PENDING',
      };

      const result = await connection
        .collection('reservations')
        .insertOne(reservation);
      cancelableReservationId = result.insertedId.toString();
    });

    it('should cancel PENDING reservation with reason', async () => {
      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .patch(`/admin/reservations/${cancelableReservationId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Book not available' })
        .expect(HttpStatus.OK);

      expect(response.body.status).toBe('CANCELLED');

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Reserva Cancelada',
          template: './reservation-cancelled',
          context: expect.objectContaining({
            reason: 'Book not available',
          }),
        }),
      );
    });

    it('should cancel CONFIRMED reservation', async () => {
      await connection
        .collection('reservations')
        .updateOne(
          { _id: new Types.ObjectId(cancelableReservationId) },
          { $set: { status: 'CONFIRMED' } },
        );

      return request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/reservations/${cancelableReservationId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Emergency cancellation' })
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.status).toBe('CANCELLED');
        });
    });

    it('should fail to cancel COMPLETED reservation', async () => {
      await connection
        .collection('reservations')
        .updateOne(
          { _id: new Types.ObjectId(cancelableReservationId) },
          { $set: { status: 'COMPLETED' } },
        );

      return request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/reservations/${cancelableReservationId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Test reason' })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'Only PENDING or CONFIRMED reservations can be cancelled',
          );
        });
    });
  });

  describe('/admin/reservations/:id/complete (PATCH) - Complete reservation', () => {
    let completableReservationId: string;

    beforeEach(async () => {
      const reservation = {
        userId: testUserId,
        bookId: testBookId,
        startDate: new Date('2024-08-01'),
        endDate: new Date('2024-08-15'),
        status: 'CONFIRMED',
      };

      const result = await connection
        .collection('reservations')
        .insertOne(reservation);
      completableReservationId = result.insertedId.toString();
    });

    it('should complete CONFIRMED reservation', async () => {
      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .patch(`/admin/reservations/${completableReservationId}/complete`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.status).toBe('COMPLETED');

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Devolución de Libro Completada - ¡Gracias!',
          template: './reservation-completed',
        }),
      );
    });

    it('should fail to complete PENDING reservation', async () => {
      await connection
        .collection('reservations')
        .updateOne(
          { _id: new Types.ObjectId(completableReservationId) },
          { $set: { status: 'PENDING' } },
        );

      return request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/reservations/${completableReservationId}/complete`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'Only CONFIRMED reservations can be completed',
          );
        });
    });
  });

  describe('/reservations/:id/cancel (PATCH) - User cancel own reservation', () => {
    let userCancelableReservationId: string;
    let otherUserReservationId: string;
    let otherUser: User;

    beforeEach(async () => {
      const userReservation = {
        userId: (testUser._id as Types.ObjectId).toHexString(),
        bookId: testBookId,
        startDate: new Date('2024-09-01'),
        endDate: new Date('2024-09-15'),
        status: 'PENDING',
      };

      const result = await connection
        .collection('reservations')
        .insertOne(userReservation);
      userCancelableReservationId = result.insertedId.toString();

      otherUser = await usersService.createUser({
        email: `otheruser-${Date.now()}@test.com`,
        password: 'password123',
        firstName: 'Other',
        lastName: 'User',
      });

      const otherUserReservation = {
        userId: (otherUser._id as Types.ObjectId).toHexString(),
        bookId: testBook2Id,
        startDate: new Date('2024-09-01'),
        endDate: new Date('2024-09-15'),
        status: 'PENDING',
      };

      const otherResult = await connection
        .collection('reservations')
        .insertOne(otherUserReservation);
      otherUserReservationId = otherResult.insertedId.toString();

      await waitForQueueToComplete(app);
      mockSendMail.mockClear();
    });

    it('should allow user to cancel own PENDING reservation', async () => {
      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .patch(`/reservations/${userCancelableReservationId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.status).toBe('CANCELLED');

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Reserva Cancelada',
          template: './reservation-cancelled',
          context: expect.objectContaining({
            reason: 'Cancelado por el usuario.',
          }),
        }),
      );
    });

    it('should fail when user tries to cancel other user reservation', () => {
      return request(app.getHttpServer() as import('http').Server)
        .patch(`/reservations/${otherUserReservationId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toContain('Reservation not found');
        });
    });

    it('should allow user to cancel CONFIRMED reservation', async () => {
      await connection
        .collection('reservations')
        .updateOne(
          { _id: new Types.ObjectId(userCancelableReservationId) },
          { $set: { status: 'CONFIRMED' } },
        );

      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .patch(`/reservations/${userCancelableReservationId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.status).toBe('CANCELLED');

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Reserva Cancelada',
          template: './reservation-cancelled',
          context: expect.objectContaining({
            reason: 'Cancelado por el usuario.',
          }),
        }),
      );
    });

    it('should fail when user tries to cancel COMPLETED reservation', async () => {
      await connection
        .collection('reservations')
        .updateOne(
          { _id: new Types.ObjectId(userCancelableReservationId) },
          { $set: { status: 'COMPLETED' } },
        );

      return request(app.getHttpServer() as import('http').Server)
        .patch(`/reservations/${userCancelableReservationId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'Only PENDING or CONFIRMED reservations can be cancelled by users',
          );
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .patch(`/reservations/${userCancelableReservationId}/cancel`)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('POST /reservations - Corrupted User Validation', () => {
    let corruptedUser: User;
    let corruptedUserToken: string;

    beforeEach(async () => {
      corruptedUser = await usersService.createUser({
        email: `corrupted-${Date.now()}@test.com`,
        password: 'password123',
        firstName: 'Corrupted',
        lastName: 'User',
      });

      const loginResponse = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/auth/login')
        .send({
          email: corruptedUser.email,
          password: 'password123',
        });
      corruptedUserToken = loginResponse.body.accessToken;

      const corruptedReservation = {
        userId: (corruptedUser._id as Types.ObjectId).toHexString(),
        bookId: testBookId,
        startDate: new Date('2024-05-01'),
        endDate: new Date('2024-05-15'),
        status: 'CORRUPTED',
      };

      await connection
        .collection('reservations')
        .insertOne(corruptedReservation);
    });

    it('should block user with CORRUPTED reservation from creating new reservation', async () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/reservations')
        .set('Authorization', `Bearer ${corruptedUserToken}`)
        .send({
          bookId: testBook2Id,
          startDate: '2024-10-01',
          endDate: '2024-10-15',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'corrupted reservations that must be resolved first',
          );
        });
    });
  });

  describe('Reservation conflicts validation', () => {
    beforeEach(async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookId: testBookId,
          startDate: '2024-12-01',
          endDate: '2024-12-15T12:00:00.000Z',
        })
        .expect(HttpStatus.CREATED);
    });

    it('should prevent creating overlapping reservation - same dates', async () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookId: testBookId,
          startDate: '2024-12-01',
          endDate: '2024-12-15T12:00:00.000Z',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'not available for the selected dates',
          );
        });
    });

    it('should prevent creating overlapping reservation', async () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookId: testBookId,
          startDate: '2024-12-15T11:59:59.000Z',
          endDate: '2024-12-20T00:00:00.000Z',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain(
            'not available for the selected dates',
          );
        });
    });

    it('should allow creating non-overlapping reservation', async () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/reservations')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          bookId: testBookId,
          startDate: '2024-12-16',
          endDate: '2024-12-30',
        })
        .expect(HttpStatus.CREATED);
    });

    afterEach(async () => {
      await connection.collection('reservations').deleteMany({});
    });
  });
});
