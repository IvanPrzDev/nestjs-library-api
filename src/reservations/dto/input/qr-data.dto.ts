import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class QRDataDto {
  @ApiProperty({
    description: 'QR code data as JSON string',
    example:
      '{"reservationId":"123","bookId":"456","userId":"789","timestamp":"2024-12-01T10:00:00.000Z","type":"LIBRARY_RESERVATION"}',
  })
  @IsString()
  @IsNotEmpty()
  qrData: string;
}
