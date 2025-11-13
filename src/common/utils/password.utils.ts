import * as crypto from 'crypto';

export function generateRandomPassword(length = 12): string {
  return crypto.randomBytes(length).toString('base64').slice(0, length);
}
