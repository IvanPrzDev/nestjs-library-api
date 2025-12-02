import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { BookGenre } from 'src/books/entities/book.entity';

export class UpdateBookDto {
  @ApiPropertyOptional({
    description: 'Book title',
    example: 'The Great Gatsby',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    description: 'Book author',
    example: 'F. Scott Fitzgerald',
  })
  @IsOptional()
  @IsString()
  author?: string;

  @ApiPropertyOptional({
    description: 'Book ISBN',
    example: '978-3-16-148410-0',
  })
  @IsOptional()
  @IsString()
  isbn?: string;

  @ApiPropertyOptional({
    description: 'Year the book was published',
    example: 1925,
  })
  @IsOptional()
  @IsNumber()
  publishedYear?: number;

  @ApiPropertyOptional({
    description: 'Book genre',
    example: 'Fiction',
    default: BookGenre.FICTION,
  })
  @IsOptional()
  @IsEnum(BookGenre)
  genre?: BookGenre;

  @ApiPropertyOptional({
    description: 'Book description',
    example: 'A novel set in the Roaring Twenties...',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Book availability', example: true })
  @IsOptional()
  @IsBoolean()
  available?: boolean;

  @ApiPropertyOptional({
    description:
      'Reason why the book is not available (only when available is false)',
    example: 'En reparación por páginas dañadas',
  })
  @IsOptional()
  @IsString()
  availabilityReason?: string;
}
