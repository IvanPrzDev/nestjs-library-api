import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SendReservationCancelledDto {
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
  @IsString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({
    description: 'End date of the reservation',
    example: '2024-06-10',
  })
  @IsString()
  @IsNotEmpty()
  endDate: string;

  @ApiPropertyOptional({
    description: 'Reason for cancellation (optional)',
    example: 'Maintenace, lost book, etc.',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
