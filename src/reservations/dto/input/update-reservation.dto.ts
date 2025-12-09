import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { ReservationStatus } from 'src/reservations/entities/reservation.entity';

export class UpdateReservationDto {
  @ApiPropertyOptional({
    description: 'User Id',
    example: '64f1a5c123456789abcdef01',
  })
  @IsMongoId()
  @IsOptional()
  userId?: string;

  @ApiPropertyOptional({
    description: 'Book Id',
    example: '64f1a5c123456789abcdef02',
  })
  @IsMongoId()
  @IsOptional()
  bookId?: string;

  @ApiPropertyOptional({
    description: 'Start Date',
    example: '2024-08-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'End Date',
    example: '2024-08-15T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  endDate?: Date;

  @ApiPropertyOptional({
    description: 'Reservation Status',
    enum: ReservationStatus,
    example: ReservationStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(ReservationStatus)
  status?: ReservationStatus;
}
