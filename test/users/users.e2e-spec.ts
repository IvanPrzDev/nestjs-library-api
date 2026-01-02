import { INestApplication, HttpStatus } from '@nestjs/common';
import { Connection } from 'mongoose';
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
import { UsersModule } from '../../src/users/users.module';
import { AuthModule } from '../../src/auth/auth.module';

describe('Users E2E - functionality User PEPE', () => {
  let app: INestApplication;
  let adminToken: string;
  let pepeToken: string;
  let connection: Connection;
  let mockSendMail: jest.MockedFunction<any>;
  let usersService: UsersService;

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
    } = await setupTestApp([UsersModule, AuthModule]);
    app = testApp;
    connection = testConnection;
    mockSendMail = mockMail;
    usersService = app.get<UsersService>(UsersService);

    adminToken = await setupTestAuth(app, usersService);
  }, 30000);

  afterAll(async () => {
    const queueMessages = await getAllQueueMessages();

    const welcomeMessages = queueMessages.filter(
      (msg) => msg.data?.template === './welcome',
    );
    const deactivationMessages = queueMessages.filter(
      (msg) => msg.data?.template === './account-deactivation',
    );
    const confirmationMessages = queueMessages.filter(
      (msg) => msg.data?.template === './email-confirmation',
    );

    expect(welcomeMessages.length).toBe(6);
    expect(deactivationMessages.length).toBe(1);
    expect(confirmationMessages.length).toBe(2);

    await cleanupTest(app, connection);
  }, 15000);

  describe('/users (POST) - Create user', () => {
    beforeEach(async () => {
      await waitForQueueToComplete(app);
      mockSendMail.mockClear();
    });

    it('should create user successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/users')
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
        .post('/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'emailtest@test.com',
          password: 'testpass456',
          firstName: 'EmailTest',
          lastName: 'User',
        })
        .expect(HttpStatus.CREATED);

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'emailtest@test.com',
          subject: 'Bienvenido al Sistema de Biblioteca',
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
        .post('/admin/users')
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
          expect(res.body).toHaveProperty('path', '/admin/users');
        });
    });

    it('should fail with invalid email format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/users')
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

      expect(pepeToken).toBeDefined();
    });

    it('should allow user to get his own information', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .get('/users')
        .set('Authorization', `Bearer ${pepeToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.email).toBe('pepe@test.com');
          expect(res.body.firstName).toBe('PEPE');
          expect(res.body.lastName).toBe('GARCÍA');
          expect(res.body._id).toBeDefined();
        });
    });

    it('should allow user to modify his own information', async () => {
      return request(app.getHttpServer() as import('http').Server)
        .patch('/users')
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
        .get('/admin/users')
        .set('Authorization', `Bearer ${pepeToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should fail when user tries to create another user', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/admin/users')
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
    beforeEach(async () => {
      await waitForQueueToComplete(app);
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

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'pepe@test.com',
          subject: 'Confirmar Desactivación de Cuenta',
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

  describe('Admin Users Management', () => {
    let testUserId: string;

    beforeAll(async () => {
      const testUser = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'testuser@admin.com',
          password: 'testpass123',
          firstName: 'Test',
          lastName: 'AdminUser',
        })
        .expect(HttpStatus.CREATED);

      testUserId = testUser.body._id;
    });

    it('should get all users as admin', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .get('/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('_id');
          expect(res.body[0]).toHaveProperty('email');
          expect(res.body[0]).toHaveProperty('firstName');
          expect(res.body[0]).not.toHaveProperty('password');
        });
    });

    it('should get specific user by id as admin', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .get(`/admin/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body._id).toBe(testUserId);
          expect(res.body.email).toBe('testuser@admin.com');
          expect(res.body.firstName).toBe('Test');
          expect(res.body.lastName).toBe('AdminUser');
          expect(res.body).not.toHaveProperty('password');
        });
    });

    it('should update user as admin', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'UpdatedTest',
          lastName: 'UpdatedUser',
        })
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.firstName).toBe('UpdatedTest');
          expect(res.body.lastName).toBe('UpdatedUser');
          expect(res.body.email).toBe('testuser@admin.com');
        });
    });

    it('should delete user as admin', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .delete(`/admin/users/${testUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.NO_CONTENT);
    });
  });

  describe('Complete Registration Flow', () => {
    beforeEach(async () => {
      await waitForQueueToComplete(app);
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

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: registerData.email,
          subject: 'Confirmar su Correo Electrónico',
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

  describe('Error Cases', () => {
    it('should fail when confirming with already used token', async () => {
      const registerData = {
        email: 'alreadyconfirmed@test.com',
        password: 'password123',
        firstName: 'Already',
        lastName: 'Confirmed',
      };

      await request(app.getHttpServer() as import('http').Server)
        .post('/users/register')
        .send(registerData)
        .expect(HttpStatus.CREATED);

      const user = await usersService.findUserByEmail(registerData.email);
      const token = user.emailConfirmationToken;

      await request(app.getHttpServer() as import('http').Server)
        .get(`/users/confirm/${token}`)
        .expect(HttpStatus.OK);

      await request(app.getHttpServer() as import('http').Server)
        .get(`/users/confirm/${token}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toBe('User not found');
        });
    });

    it('should fail with invalid user ID format in admin endpoints', async () => {
      const invalidId = 'invalid-id-format';

      await request(app.getHttpServer() as import('http').Server)
        .get(`/admin/users/${invalidId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toBe('Invalid user ID format.');
        });

      await request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/users/${invalidId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ firstName: 'Test' })
        .expect(HttpStatus.BAD_REQUEST);

      await request(app.getHttpServer() as import('http').Server)
        .delete(`/admin/users/${invalidId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail when trying to find non-existent user', async () => {
      const validButNonExistentId = '507f1f77bcf86cd799439011';

      await request(app.getHttpServer() as import('http').Server)
        .get(`/admin/users/${validButNonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toBe(
            `User with ID ${validButNonExistentId} not found`,
          );
        });
    });

    it('should fail when trying to update non-existent user', async () => {
      const validButNonExistentId = '507f1f77bcf86cd799439012';

      await request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/users/${validButNonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ firstName: 'Test' })
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.message).toBe(
            `User with ID ${validButNonExistentId} not found`,
          );
        });
    });

    it('should fail when trying to delete non-existent user', async () => {
      const validButNonExistentId = '507f1f77bcf86cd799439013';

      await request(app.getHttpServer() as import('http').Server)
        .delete(`/admin/users/${validButNonExistentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.message).toBe(
            `User with ID ${validButNonExistentId} not found`,
          );
        });
    });

    it('should fail deactivation request for already deactivated user', async () => {
      const testUser = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'inactive@test.com',
          password: 'password123',
          firstName: 'Inactive',
          lastName: 'User',
        })
        .expect(HttpStatus.CREATED);

      await usersService.updateUser(testUser.body._id as string, {
        isActive: false,
      });

      try {
        await usersService.requestDeactivation(testUser.body._id as string);
        fail('Should have thrown BadRequestException');
      } catch (error) {
        expect(error.message).toBe('Account is already deactivated');
      }
    });

    it('should fail deactivation confirmation for already deactivated user', async () => {
      const testUser = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'alreadyinactive@test.com',
          password: 'password123',
          firstName: 'AlreadyInactive',
          lastName: 'User',
        })
        .expect(HttpStatus.CREATED);

      const testToken = 'test-deactivation-token';
      await usersService.updateUser(testUser.body._id as string, {
        isActive: false,
        emailConfirmationToken: testToken,
      });

      try {
        await usersService.confirmDeactivation(testToken);
        fail('Should have thrown BadRequestException');
      } catch (error) {
        expect(error.message).toBe('Account is already deactivated');
      }
    });
  });
});
