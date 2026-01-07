import { BadRequestException } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

export function parseLibraryQRData(qrData: string): string {
  if (!qrData || typeof qrData !== 'string' || qrData.trim() === '') {
    throw new BadRequestException('Invalid QR code format');
  }

  const reservationId = qrData.trim();

  if (!isValidObjectId(reservationId)) {
    throw new BadRequestException('Invalid reservation ID in QR code');
  }

  return reservationId;
}
