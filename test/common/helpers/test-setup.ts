import { config } from 'dotenv';
config();

import { Connection } from 'mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';

import { GlobalExceptionFilter } from '../../../src/common/filters/global-exception.filter';
import { UsersService } from '../../../src/users/users.service';
import { UsersModule } from '../../../src/users/users.module';
import { AuthModule } from '../../../src/auth/auth.module';

export async function setupTestApp(): Promise<{
  app: INestApplication;
  usersService: UsersService;
  connection: Connection;
}> {
  const TEST_DB_URI = process.env.MONGODB_URI;
  console.log(
    'TEST SETUP - Using MongoDB URI:',
    TEST_DB_URI,
    'with database: test',
  );

  // 1. Use AppModule but override MongoDB connection
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true }),
      MongooseModule.forRoot(TEST_DB_URI, { dbName: 'test' }),
      UsersModule,
      AuthModule,
    ],
  }).compile();

  const app = moduleFixture.createNestApplication();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());

  await app.init();

  // 2. Get services to create test admin
  const usersService = moduleFixture.get<UsersService>(UsersService);
  const connection = moduleFixture.get<Connection>(getConnectionToken());

  return { app, usersService, connection };
}
