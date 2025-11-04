import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import request from 'supertest';

import { setupTestApp, cleanupTest, setupTestAuth } from './common/helpers';

describe('Users E2E - functionality PEPE', () => {
  let app: INestApplication;
  let adminToken: string;
  let connection: Connection;

  beforeAll(async () => {
    // Setup test app
    const {
      app: testApp,
      usersService,
      connection: testConnection,
    } = await setupTestApp();
    app = testApp;
    connection = testConnection;

    // Setup authentication
    adminToken = await setupTestAuth(app, usersService);
  }, 30000);

  afterAll(async () => {
    await cleanupTest(app, connection);
  }, 15000);

  describe('/users (POST) - Create user PEPE', () => {
    it('should create user PEPE successfully', () => {
      const uniqueEmail = `pepe-${Date.now()}@example.com`; // Unique email to avoid duplicates

      return request(app.getHttpServer() as import('http').Server)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`) // Token obtained in beforeAll
        .send({
          email: uniqueEmail,
          password: 'user123',
          firstName: 'PEPE',
          lastName: 'GARCÍA',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.firstName).toBe('PEPE');
          expect(res.body.email).toBe(uniqueEmail);
          expect(res.body).not.toHaveProperty('password');
          expect(res.body).toHaveProperty('_id');
          expect(res.body.role).toBe('user'); // Default is user
          expect(res.body.isActive).toBe(true);
        });
    });

    it('should fail without required email field', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          // Missing email
          password: 'user123',
          firstName: 'PEPE',
          lastName: 'GARCÍA',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.statusCode).toBe(400);
          expect(res.body.message).toEqual(
            expect.arrayContaining([expect.stringContaining('email')]),
          );
          expect(res.body).toHaveProperty('timestamp');
          expect(res.body).toHaveProperty('path', '/users');
        });
    });

    it('should fail with invalid email format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'invalid-email-without-at-symbol', // Invalid email
          password: 'user123',
          firstName: 'PEPE',
          lastName: 'GARCÍA',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.statusCode).toBe(400);
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('must be an email'),
            ]),
          );
        });
    });

    it('should fail without authentication', () => {
      return (
        request(app.getHttpServer() as import('http').Server)
          .post('/users')
          // Missing Authorization header
          .send({
            email: 'test@example.com',
            password: 'user123',
            firstName: 'Test',
            lastName: 'User',
          })
          .expect(401)
      ); // Unauthorized
    });
  });
});
