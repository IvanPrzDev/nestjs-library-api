import { Connection } from 'mongoose';
import { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

export async function cleanupTest(
  app: INestApplication,
  connection: Connection,
) {
  if (connection && connection.db) {
    const dbName = connection.db.databaseName;
    console.log('Cleaning up test database:', dbName);

    if (
      dbName.includes('test') ||
      dbName.endsWith('_test') ||
      dbName.startsWith('test_')
    ) {
      await connection.db.dropDatabase();
      console.log('Test database dropped successfully:', dbName);
    } else {
      console.error('Database cleanup SKIPPED for safety');
      throw new Error(
        `Safety check failed: Cannot drop non-test database: ${dbName}`,
      );
    }
  }

  try {
    const emailQueue = app.get<Queue>(getQueueToken('email'));

    await emailQueue.drain(true);
    await emailQueue.clean(0, 1000, 'completed');
    await emailQueue.clean(0, 1000, 'failed');
    await emailQueue.obliterate({ force: true });

    console.log('Cleaning up test queue: email (test instance)');
  } catch (error) {
    console.warn('Warning: Could not clean up queue:', error.message);
  }

  try {
    await app?.close();
  } catch (error) {
    console.warn('Warning: Could not close app:', error.message);
  }
}
