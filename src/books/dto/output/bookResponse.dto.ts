import { Exclude, Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { BookGenre } from 'src/books/entities/book.entity';

@Exclude()
export class BookResponseDto {
  @ApiProperty({
    description: 'Book unique mongo identifier',
    example: '64f1a5c123456789abcdef01',
  })
  @Expose()
  _id: string;

  @ApiProperty({
    description: 'Book title',
    example: 'The Great Gatsby',
  })
  @Expose()
  title: string;

  @ApiProperty({
    description: 'Book author',
    example: 'F. Scott Fitzgerald',
  })
  @Expose()
  author: string;

  @ApiProperty({
    description: 'Book ISBN',
    example: '978-3-16-148410-0',
  })
  @Expose()
  isbn: string;

  @ApiProperty({
    description: 'Book genre',
    default: BookGenre.LITERATURE,
    example: BookGenre.LITERATURE,
  })
  @Expose()
  genre: BookGenre;

  @ApiProperty({
    description: 'Book published year',
    example: 1925,
  })
  @Expose()
  publishedYear: number;

  @ApiProperty({
    description: 'Book description',
    example: 'A novel set in the Roaring Twenties...',
  })
  @Expose()
  description: string;

  @ApiProperty({
    description: 'Date when book was created',
    example: '2023-01-01T00:00:00.000Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when book was last updated',
    example: '2023-01-01T00:00:00.000Z',
  })
  @Expose()
  updatedAt: Date;

  @ApiProperty({ description: 'Book availability', example: true })
  @Expose()
  available: boolean;

  @ApiProperty({
    description: 'Whether the book is fully available for reservation',
    example: true,
  })
  @Expose()
  isAvailable: boolean;

  @ApiProperty({
    description: 'Reason why book is unavailable',
    example: 'MAINTENANCE',
    enum: ['MAINTENANCE', 'RESERVED'],
    nullable: true,
  })
  @Expose()
  reasonUnavailable: string | null;

  @ApiProperty({
    description: 'Whether the physical book is available (not in maintenance)',
    example: true,
  })
  @Expose()
  physicallyAvailable: boolean;

  @ApiProperty({
    description: 'Periods when the book is not available',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        startDate: { type: 'string', example: '2024-08-01T00:00:00.000Z' },
        endDate: { type: 'string', example: '2024-08-10T00:00:00.000Z' },
        status: {
          type: 'string',
          example: 'PENDING',
          enum: ['PENDING', 'CONFIRMED'],
        },
      },
    },
  })
  @Expose()
  unavailablePeriods: Array<{
    startDate: Date;
    endDate: Date;
    status: string;
  }>;

  @ApiProperty({
    description: 'Next available date for reservation',
    example: '2024-08-11T00:00:00.000Z',
  })
  @Expose()
  nextAvailableDate: Date;

  @ApiProperty({
    description: 'Maintenance status of the book',
    example: 'NONE',
    enum: ['ACTIVE', 'NONE'],
  })
  @Expose()
  maintenanceStatus: string;
}
