import { HttpStatus, INestApplication } from '@nestjs/common';
import { Connection, Types } from 'mongoose';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { setupTestApp, cleanupTest, waitForQueueToComplete } from '../common';
import { UsersService } from 'src/users/users.service';
import { UsersModule } from 'src/users/users.module';
import { AuthModule } from 'src/auth/auth.module';
import request from 'supertest';

describe('Auth E2E Test - Forgot Password', () => {
  let app: INestApplication;
  let connection: Connection;
  let usersService: UsersService;
  let mockSendMail: jest.MockedFunction<any>;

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
  }, 30000);

  afterAll(async () => {
    const queueMessages = await getAllQueueMessages();

    const passwordResetMessages = queueMessages.filter(
      (msg) => msg.data?.template === './password-reset',
    );

    expect(passwordResetMessages.length).toBe(1);

    await cleanupTest(app, connection);
  }, 15000);

  describe('/auth/forgot-password (POST) - Request password reset', () => {
    beforeEach(async () => {
      await connection.collection('users').deleteMany({});
      await usersService.createUser({
        email: 'reset@example.com',
        password: 'oldPassword123',
        firstName: 'Reset',
        lastName: 'User',
      });
      await waitForQueueToComplete(app);
      mockSendMail.mockClear();
    });

    it('should send password reset email', async () => {
      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/auth/forgot-password')
        .send({ email: 'reset@example.com' })
        .expect(HttpStatus.CREATED);

      expect(response.body.message).toBe(
        'If that email is registered, a password reset has been sent',
      );

      await waitForQueueToComplete(app);

      expect(mockSendMail).toHaveBeenCalledTimes(1);
      expect(mockSendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'reset@example.com',
          subject: 'Restablecer su Contraseña',
          template: './password-reset',
          context: expect.objectContaining({
            firstName: 'Reset',
            resetUrl: expect.any(String),
          }),
        }),
      );
    });

    it('should return same message for non-existent email', async () => {
      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/auth/forgot-password')
        .send({ email: 'nonexistent@example.com' })
        .expect(HttpStatus.CREATED);

      expect(response.body.message).toBe(
        'If that email is registered, a password reset has been sent',
      );
      expect(mockSendMail).not.toHaveBeenCalled();
    });

    it('should fail with invalid email format', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/forgot-password')
        .send({ email: 'invalid-email' })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail without email', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/forgot-password')
        .send({})
        .expect(HttpStatus.BAD_REQUEST);
    });
  });

  describe('/auth/login (POST) - User authentication', () => {
    beforeEach(async () => {
      await connection.collection('users').deleteMany({});
      await usersService.createUser({
        email: 'active@example.com',
        password: 'password123',
        firstName: 'Active',
        lastName: 'User',
        role: 'user' as any,
      });
      await usersService.createUser({
        email: 'inactive@example.com',
        password: 'password123',
        firstName: 'Inactive',
        lastName: 'User',
      });
      const inactiveUser = await usersService.findUserByEmail(
        'inactive@example.com',
      );
      await usersService.updateUser(
        (inactiveUser._id as Types.ObjectId).toHexString(),
        {
          isActive: false,
        },
      );
      mockSendMail.mockClear();
    });

    it('should login successfully with valid credentials', async () => {
      const response = await request(
        app.getHttpServer() as import('http').Server,
      )
        .post('/auth/login')
        .send({
          email: 'active@example.com',
          password: 'password123',
        })
        .expect(HttpStatus.CREATED);

      expect(response.body.accessToken).toBeDefined();
      expect(typeof response.body.accessToken).toBe('string');
    });

    it('should fail with incorrect password', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/login')
        .send({
          email: 'active@example.com',
          password: 'wrongpassword',
        })
        .expect(HttpStatus.UNAUTHORIZED)
        .expect((res) => {
          expect(res.body.message).toBe('Invalid credentials');
        });
    });

    it('should fail with non-existent user', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123',
        })
        .expect(HttpStatus.UNAUTHORIZED)
        .expect((res) => {
          expect(res.body.message).toBe('Invalid credentials');
        });
    });

    it('should fail with inactive user', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/login')
        .send({
          email: 'inactive@example.com',
          password: 'password123',
        })
        .expect(HttpStatus.FORBIDDEN)
        .expect((res) => {
          expect(res.body.message).toBe('Account is deactivated');
        });
    });

    it('should fail without email', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/login')
        .send({
          password: 'password123',
        })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail without password', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/login')
        .send({
          email: 'active@example.com',
        })
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should fail with invalid email format', async () => {
      await request(app.getHttpServer() as import('http').Server)
        .post('/auth/login')
        .send({
          email: 'invalid-email',
          password: 'password123',
        })
        .expect(HttpStatus.BAD_REQUEST);
    });
  });
});
