import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsNotEmpty, IsDateString } from 'class-validator';

export class SendReservationPendingDto {
  @ApiProperty({
    description: 'Recipient email address',
    example: 'user@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Recipient first name',
    example: 'John',
  })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Title of the book',
    example: 'The Great Gatsby',
  })
  @IsString()
  @IsNotEmpty()
  bookTitle: string;

  @ApiProperty({
    description: 'Author of the book',
    example: 'F. Scott Fitzgerald',
  })
  @IsString()
  @IsNotEmpty()
  bookAuthor: string;

  @ApiProperty({
    description: 'Start date of the reservation',
    example: '2024-06-01',
  })
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({
    description: 'End date of the reservation',
    example: '2024-06-10',
  })
  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty({
    description: 'QR code for the reservation',
    example: 'some-qr-code-string',
  })
  @IsString()
  @IsNotEmpty()
  qrCode: string;

  @ApiProperty({
    description: 'Reservation ID',
    example: '64f1a5c123456789abcdef01',
  })
  @IsString()
  @IsNotEmpty()
  reservationId: string;
}
