import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { ReservationStatus } from 'src/reservations/entities/reservation.entity';

@Exclude()
export class ReservationResponseDto {
  @ApiProperty({
    description: 'Reservation Id',
    example: '64f1b6d123456789abcdef03',
  })
  @Expose()
  _id: string;

  @ApiProperty({
    description: 'User Id made reservation',
    example: '64f1a5c123456789abcdef01',
  })
  @Expose()
  userId: string;

  @ApiProperty({
    description: 'Book Id reserved',
    example: '64f1a5c123456789abcdef02',
  })
  @Expose()
  bookId: string;

  @ApiProperty({
    description: 'Start Date of the reservation',
    example: '2024-08-01T00:00:00.000Z',
  })
  @Expose()
  startDate: Date;

  @ApiProperty({
    description: 'End Date of the reservation',
    example: '2024-08-15T00:00:00.000Z',
  })
  @Expose()
  endDate: Date;

  @ApiProperty({
    description: 'Reservation status',
    enum: ReservationStatus,
    example: 'PENDING',
  })
  @Expose()
  status: ReservationStatus;

  @ApiProperty({
    description: 'Reservation creation timestamp',
    example: '2024-07-25T12:34:56.789Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Reservation last update timestamp',
    example: '2024-07-26T12:34:56.789Z',
  })
  @Expose()
  updatedAt: Date;
}
