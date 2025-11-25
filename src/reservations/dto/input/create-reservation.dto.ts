import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsMongoId, IsNotEmpty } from 'class-validator';

export class CreateReservationDto {
  @ApiProperty({ description: 'User Id', example: '64f1a5c123456789abcdef01' })
  @IsMongoId()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ description: 'Book Id', example: '64f1a5c123456789abcdef02' })
  @IsMongoId()
  @IsNotEmpty()
  bookId: string;

  @ApiProperty({
    description: 'Start Date',
    example: '2024-08-01T00:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  startDate: Date;

  @ApiProperty({
    description: 'End Date',
    example: '2024-08-15T00:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  endDate: Date;
}
