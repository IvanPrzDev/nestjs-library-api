import { config } from 'dotenv';
config();

import { Connection } from 'mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { MailerService } from '@nestjs-modules/mailer';

import { GlobalExceptionFilter } from '../../src/common/exceptions/global-exception.filter';

export async function setupTestApp(modules: any[] = []): Promise<{
  app: INestApplication;
  connection: Connection;
  mockSendMail: jest.MockedFunction<any>;
}> {
  const TEST_DB_URI = process.env.MONGODB_URI;

  const mockSendMail = jest.fn().mockResolvedValue(true);
  const mockMailerService = {
    sendMail: mockSendMail.bind(null),
  } as any;

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true }),
      MongooseModule.forRoot(TEST_DB_URI, { dbName: 'test' }),
      ...modules,
    ],
  })
    .overrideProvider(MailerService)
    .useValue(mockMailerService)
    .compile();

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

  const connection = moduleFixture.get<Connection>(getConnectionToken());

  return { app, connection, mockSendMail };
}
