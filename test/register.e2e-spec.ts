import { HttpStatus, INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import { setupTestApp, cleanupTest } from './common';
import { UsersService } from 'src/users/users.service';
import { UsersModule } from 'src/users/users.module';
import { AuthModule } from 'src/auth/auth.module';
import request from 'supertest';

describe('Register E2E Test', () => {
  let app: INestApplication;
  let connection: Connection;
  let usersService: UsersService;
  let mockSendMail: jest.MockedFunction<any>;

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
    await cleanupTest(app, connection);
  }, 15000);

  describe('Complete Registration Flow', () => {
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
