import request from 'supertest';
import { INestApplication, HttpStatus } from '@nestjs/common';
import { UsersService } from '../../../src/users/users.service';

export async function setupTestAuth(
  app: INestApplication,
  usersService: UsersService,
) {
  async function createTestAdminUser(usersService: UsersService) {
    const adminData = {
      email: 'admin@test.com',
      password: 'admin123',
      firstName: 'Admin',
      lastName: 'Test',
      role: 'admin' as any,
    };

    await usersService.createUser(adminData);
    console.log('Test admin user created successfully');
  }

  await createTestAdminUser(usersService);
  const loginResponse = await request(
    app.getHttpServer() as import('http').Server,
  )
    .post('/auth/login')
    .send({
      email: 'admin@test.com',
      password: 'admin123',
    })
    .expect(HttpStatus.CREATED);

  return loginResponse.body.accessToken;
}
