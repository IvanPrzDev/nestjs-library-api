import type { JobsOptions } from 'bullmq';
import * as dotenv from 'dotenv';
dotenv.config();

export const emailQueueConfig = {
  attempts: parseInt(process.env.QUEUE_EMAIL_ATTEMPTS) || 3,
  backoff: {
    type: process.env.QUEUE_EMAIL_BACKOFF_TYPE || 'exponential',
    delay: parseInt(process.env.QUEUE_EMAIL_BACKOFF_DELAY) || 2000,
  },
} as JobsOptions;
