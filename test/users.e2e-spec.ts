import { INestApplication, HttpStatus } from '@nestjs/common';
import { Connection } from 'mongoose';
import request from 'supertest';

import { setupTestApp, cleanupTest, setupTestAuth } from './common';
import { UsersService } from '../src/users/users.service';
import { UsersModule } from '../src/users/users.module';
import { AuthModule } from '../src/auth/auth.module';

describe('Users E2E - functionality User PEPE', () => {
  let app: INestApplication;
  let adminToken: string;
  let pepeToken: string;
  let connection: Connection;

  beforeAll(async () => {
    const { app: testApp, connection: testConnection } = await setupTestApp([
      UsersModule,
      AuthModule,
    ]);
    app = testApp;
    connection = testConnection;
    const usersService = app.get<UsersService>(UsersService);

    adminToken = await setupTestAuth(app, usersService);
  }, 30000);

  afterAll(async () => {
    await cleanupTest(app, connection);
  }, 15000);

  describe('/users (POST) - Create user', () => {
    it('should create user successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'pepe@test.com',
          password: 'user123',
          firstName: 'PEPE',
          lastName: 'GARCÍA',
        })
        .expect(HttpStatus.CREATED)
        .expect((res) => {
          expect(res.body.firstName).toBe('PEPE');
          expect(res.body.email).toBe('pepe@test.com');
          expect(res.body).not.toHaveProperty('password');
          expect(res.body).toHaveProperty('_id');
          expect(res.body.role).toBe('user');
          expect(res.body.isActive).toBe(true);
        });
    });

    it('should fail without required email field', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          password: 'user123',
          firstName: 'PEPE',
          lastName: 'GARCÍA',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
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
          email: 'invalid-email-without-at-symbol',
          password: 'user123',
          firstName: 'PEPE',
          lastName: 'GARCÍA',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
          expect(res.body.message).toEqual(
            expect.arrayContaining([
              expect.stringContaining('must be an email'),
            ]),
          );
        });
    });
  });

  describe('/users - Authorization tests with user', () => {
    let pepeId: string;

    it('should login as user and get user bearer token', async () => {
      const pepeLoginResponse = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/auth/login')
        .send({
          email: 'pepe@test.com',
          password: 'user123',
        })
        .expect(HttpStatus.CREATED);

      pepeToken = pepeLoginResponse.body.accessToken;

      const usersService = app.get<UsersService>(UsersService);
      const pepeUser = await usersService.findUserByEmail('pepe@test.com');
      pepeId = (pepeUser._id as any).toHexString();

      expect(pepeToken).toBeDefined();
      expect(pepeId).toBeDefined();
    });

    it('should allow user to get his own information', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .get(`/users/${pepeId}`)
        .set('Authorization', `Bearer ${pepeToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.email).toBe('pepe@test.com');
          expect(res.body.firstName).toBe('PEPE');
          expect(res.body.lastName).toBe('GARCÍA');
          expect(res.body._id).toBe(pepeId);
        });
    });

    it('should allow user to modify his own information', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .patch(`/users/${pepeId}`)
        .set('Authorization', `Bearer ${pepeToken}`)
        .send({
          lastName: 'PÉREZ',
        })
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.lastName).toBe('PÉREZ');
          expect(res.body.firstName).toBe('PEPE');
          expect(res.body.email).toBe('pepe@test.com');
        });
    });

    it('should fail when user tries to get all users', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .get('/users')
        .set('Authorization', `Bearer ${pepeToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should fail when user tries to create another user', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/users')
        .set('Authorization', `Bearer ${pepeToken}`)
        .send({
          email: 'otro@test.com',
          password: 'password123',
          firstName: 'Otro',
          lastName: 'Usuario',
        })
        .expect(HttpStatus.FORBIDDEN);
    });
  });
});
