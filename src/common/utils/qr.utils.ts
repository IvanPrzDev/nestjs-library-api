import { BadRequestException } from '@nestjs/common';

export interface ParsedQRData {
  reservationId: string;
  bookId: string;
  userId: string;
  timestamp: string;
  type: string;
}

export function parseLibraryQRData(qrData: string): ParsedQRData {
  try {
    const parsed = JSON.parse(qrData);

    if (parsed.type !== 'LIBRARY_RESERVATION') {
      throw new BadRequestException('Invalid QR code type');
    }

    if (!parsed.reservationId || !parsed.bookId || !parsed.userId) {
      throw new BadRequestException('QR code missing required data');
    }

    return parsed as ParsedQRData;
  } catch {
    throw new BadRequestException('Invalid QR code format');
  }
}
