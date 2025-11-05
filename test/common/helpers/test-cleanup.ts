import { Connection } from 'mongoose';
import { INestApplication } from '@nestjs/common';

export async function cleanupTest(
  app: INestApplication,
  connection: Connection,
) {
  if (connection && connection.db) {
    const dbName = connection.db.databaseName;
    console.log('Cleaning up test database:', dbName);
    await connection.db.dropDatabase();
  }

  try {
    await app?.close();
  } catch (error) {
    console.warn('Warning: Could not close app:', error.message);
  }
}
