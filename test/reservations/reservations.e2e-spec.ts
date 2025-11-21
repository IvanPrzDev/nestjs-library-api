import { INestApplication, HttpStatus } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import request from 'supertest';

import { setupTestApp, cleanupTest, setupTestAuth } from '../common';
import { UsersService } from '../../src/users/users.service';
import { BooksService } from '../../src/books/books.service';
import { ReservationsModule } from '../../src/reservations/reservations.module';
import { AuthModule } from '../../src/auth/auth.module';
import { UsersModule } from '../../src/users/users.module';
import { BooksModule } from '../../src/books/books.module';

describe('Reservations E2E - Admin functionality', () => {
  let app: INestApplication;
  let adminToken: string;
  let connection: Connection;
  let usersService: UsersService;
  let booksService: BooksService;
  let createdReservationId: string;
  let testUserId: string;
  let testBookId: string;

  beforeAll(async () => {
    const { app: testApp, connection: testConnection } = await setupTestApp([
      ReservationsModule,
      UsersModule,
      BooksModule,
      AuthModule,
    ]);
    app = testApp;
    connection = testConnection;
    usersService = app.get<UsersService>(UsersService);
    booksService = app.get<BooksService>(BooksService);
    adminToken = await setupTestAuth(app, usersService);

    const testUser = await usersService.createUser({
      email: 'testuser@reservation.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User',
    });
    testUserId = (testUser._id as Types.ObjectId).toHexString();

    const testBook = await booksService.createBook({
      title: 'Test Book for Reservations',
      author: 'Test Author',
      isbn: '978-1-11-111111-1',
    });
    testBookId = (testBook._id as Types.ObjectId).toHexString();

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
  }, 30000);

  afterAll(async () => {
    await cleanupTest(app, connection);
  }, 15000);

  describe('/admin/reservations (GET) - Get all reservations', () => {
    it('should get list with one reservation', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBe(1);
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
    it('should get list with one reservation for test book', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/admin/reservations/book/${testBookId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBe(1);
          expect(res.body[0].bookId).toBe(testBookId);
        });
    });

    it('should fail with invalid book ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/reservations/book/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toContain('Invalid book ID format');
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
});
