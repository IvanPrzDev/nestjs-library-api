import { Connection } from 'mongoose';
import { INestApplication } from '@nestjs/common';

export async function cleanupTest(
  app: INestApplication,
  connection: Connection,
) {
  // 1. Cleanup test database
  if (connection && connection.db) {
    const dbName = connection.db.databaseName;
    console.log('Cleaning up test database:', dbName);
    await connection.db.dropDatabase();
  }

  // 2. Clean shutdown
  try {
    await app?.close();
  } catch (error) {
    console.warn('Warning: Could not close app:', error.message);
  }
}
