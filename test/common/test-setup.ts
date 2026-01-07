import { config } from 'dotenv';
config();

import { Connection } from 'mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { MailerService } from '@nestjs-modules/mailer';
import { BullModule } from '@nestjs/bullmq';

import { GlobalExceptionFilter } from '../../src/common/exceptions/global-exception.filter';
import { QueueModule } from '../../src/queue/queue.module';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

export async function setupTestApp(modules: any[] = []): Promise<{
  app: INestApplication;
  connection: Connection;
  mockSendMail: jest.MockedFunction<any>;
}> {
  const TEST_DB_URI = process.env.MONGODB_URI + 'test_library_api';

  const mockSendMail = jest.fn().mockResolvedValue(true);
  const mockMailerService = {
    sendMail: mockSendMail.bind(null),
  } as any;

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true }),
      MongooseModule.forRoot(TEST_DB_URI),
      BullModule.forRoot({
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: 6380,
        },
      }),
      QueueModule,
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

  console.log('Test connected to database:', connection.db.databaseName);

  if (connection && connection.db) {
    const dbName = connection.db.databaseName;
    if (
      dbName.includes('test') ||
      dbName.endsWith('_test') ||
      dbName.startsWith('test_')
    ) {
      await connection.db.dropDatabase();
      console.log('Test database cleaned before test suite');
    }
  }

  try {
    const emailQueue = app.get<Queue>(getQueueToken('email'));
    await emailQueue.drain(true);
    await emailQueue.clean(0, 1000, 'completed');
    await emailQueue.clean(0, 1000, 'failed');
    console.log('Test queue cleaned before test suite');
  } catch (error) {
    console.warn('Warning: Could not clean queue on setup:', error.message);
  }

  return { app, connection, mockSendMail };
}

export async function waitForQueueToComplete(
  app: INestApplication,
  maxWaitMs: number = 5000,
): Promise<void> {
  try {
    const emailQueue = app.get<Queue>(getQueueToken('email'));
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
      const waiting = await emailQueue.getWaiting();
      const active = await emailQueue.getActive();

      if (waiting.length === 0 && active.length === 0) {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    throw new Error(`Queue did not complete within ${maxWaitMs}ms`);
  } catch (error) {
    console.warn(
      'Could not access queue, falling back to simple delay:',
      error.message,
    );
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
