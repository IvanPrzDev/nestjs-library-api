import { INestApplication, HttpStatus } from '@nestjs/common';
import { Connection } from 'mongoose';
import request from 'supertest';

import { setupTestApp, cleanupTest, setupTestAuth } from '../common';
import { UsersService } from '../../src/users/users.service';
import { UsersModule } from '../../src/users/users.module';
import { AuthModule } from '../../src/auth/auth.module';

describe('Users E2E - functionality User PEPE', () => {
  let app: INestApplication;
  let adminToken: string;
  let pepeToken: string;
  let connection: Connection;
  let mockSendMail: jest.MockedFunction<any>;
  let usersService: UsersService;

  beforeAll(async () => {
    const {
      app: testApp,
      connection: testConnection,
      mockSendMail: mockMail,
    } = await setupTestApp([UsersModule, AuthModule]);
    app = testApp;
    connection = testConnection;
    mockSendMail = mockMail;
    usersService = app.get<UsersService>(UsersService);

    adminToken = await setupTestAuth(app, usersService);
  }, 30000);

  afterAll(async () => {
    await cleanupTest(app, connection);
  }, 15000);

  describe('/users (POST) - Create user', () => {
    beforeEach(() => {
      mockSendMail.mockClear();
    });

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

    it('should send welcome email with password when creating user', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'emailtest@test.com',
          password: 'testpass456',
          firstName: 'EmailTest',
          lastName: 'User',
        })
        .expect(HttpStatus.CREATED);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'emailtest@test.com',
          subject: 'Welcome to Library System',
          template: './welcome',
          context: expect.objectContaining({
            firstName: 'EmailTest',
            password: 'testpass456',
          }),
        }),
      );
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
  describe('users - User Self-Deactivation', () => {
    beforeEach(() => {
      mockSendMail.mockClear();
    });

    it('should allow user Pepe to request account deactivation', async () => {
      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/users/request-deactivation')
        .set('Authorization', `Bearer ${pepeToken}`)
        .expect(HttpStatus.CREATED);

      expect(response.body.message).toBe(
        'Deactivation email sent successfully',
      );
      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'pepe@test.com',
          subject: 'Confirm Account Deactivation',
          template: './account-deactivation',
          context: expect.objectContaining({
            firstName: 'PEPE',
            confirmationUrl: expect.stringContaining('confirm-deactivation'),
          }),
        }),
      );
    });
    it('should confirm account deactivation and disable login', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/users/confirm-deactivation/:token')
        .set('Authorization', `Bearer ${pepeToken}`);

      const userService = app.get<UsersService>(UsersService);
      const pepe = await userService.findUserByEmail('pepe@test.com');
      const deactivationToken = pepe.emailConfirmationToken;

      const confirmResponse = await request(
        app.getHttpServer() as import('http').Server,
      )
        .get(`/users/confirm-deactivation/${deactivationToken}`)
        .expect(HttpStatus.OK);

      expect(confirmResponse.body.message).toBe(
        'Account deactivated successfully',
      );
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/login')
        .send({
          email: 'pepe@test.com',
          password: 'password123',
        })
        .expect(HttpStatus.FORBIDDEN)
        .expect((res) => {
          expect(res.body.message).toBe('Account is deactivated');
        });
    });
    it('should not allow deactivation request for already deactivated account', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/users/request-deactivation')
        .set('Authorization', `Bearer ${pepeToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });
  it('should fail deactivation request without authentication', async () => {
    await request(app.getHttpServer() as import('http').Server)
      .post('/users/request-deactivation')
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('should fail confirmation with invalid token', async () => {
    await request(app.getHttpServer() as import('http').Server)
      .get('/users/confirm-deactivation/invalid-token')
      .expect(HttpStatus.NOT_FOUND)
      .expect((res) => {
        expect(res.body.message).toBe('Invalid deactivation token');
      });
  });

  it('should fail confirmation with empty token', async () => {
    await request(app.getHttpServer() as import('http').Server)
      .get('/users/confirm-deactivation/')
      .expect(HttpStatus.UNAUTHORIZED);
  });

  describe('Complete Registration Flow', () => {
    beforeEach(() => {
      mockSendMail.mockClear();
    });

    it('should register a new user and send confirmation email, confirm and login', async () => {
      const registerData = {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      const registerResponse = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/users/register')
        .send(registerData)
        .expect(HttpStatus.CREATED);

      expect(registerResponse.body).toHaveProperty('_id');
      expect(registerResponse.body.email).toBe(registerData.email);
      expect(registerResponse.body.firstName).toBe(registerData.firstName);
      expect(registerResponse.body.lastName).toBe(registerData.lastName);
      expect(registerResponse.body.isActive).toBe(false);
      expect(registerResponse.body).not.toHaveProperty('password');

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: registerData.email,
          subject: 'Confirm Your Email',
          template: './email-confirmation',
          context: expect.objectContaining({
            firstName: 'Test',
            confirmationUrl: expect.any(String),
          }),
        }),
      );

      const user = await usersService.findUserByEmail(registerData.email);
      expect(user).toBeDefined();
      expect(user.isActive).toBe(false);
      expect(user.emailConfirmationToken).toBeDefined();

      const token = user.emailConfirmationToken;

      const confirmResponse = await request(
        app.getHttpServer() as import('http').Server,
      )
        .get(`/users/confirm/${token}`)
        .expect(HttpStatus.OK);

      expect(confirmResponse.body.message).toContain(
        'Email confirmed successfully',
      );

      const activeUser = await usersService.findUserByEmail(registerData.email);
      expect(activeUser.isActive).toBe(true);
      expect(activeUser.emailConfirmationToken).toBeNull();

      const loginResponse = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/auth/login')
        .send({
          email: registerData.email,
          password: registerData.password,
        })
        .expect(HttpStatus.CREATED);

      expect(loginResponse.body.accessToken).toBeDefined();
    });
  });
});
