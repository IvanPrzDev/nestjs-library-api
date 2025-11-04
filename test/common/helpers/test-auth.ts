import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { UsersService } from '../../../src/users/users.service';

export async function setupTestAuth(
  app: INestApplication,
  usersService: UsersService,
) {
  // Helper function to create admin user using NestJS service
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

  // 3. Create admin user for tests using the service
  await createTestAdminUser(usersService);

  // 4. Login with test admin user
  const loginResponse = await request(
    app.getHttpServer() as import('http').Server,
  )
    .post('/auth/login')
    .send({
      email: 'admin@test.com',
      password: 'admin123',
    })
    .expect(201);

  return loginResponse.body.accessToken;
}
