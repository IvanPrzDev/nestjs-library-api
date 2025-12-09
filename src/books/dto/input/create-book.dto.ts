import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { BookGenre } from 'src/books/entities/book.entity';

export class CreateBookDto {
  @ApiProperty({
    description: 'Title of the book',
    example: 'The Great Gatsby',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Author of the book',
    example: 'F. Scott Fitzgerald',
  })
  @IsString()
  @IsNotEmpty()
  author: string;

  @ApiPropertyOptional({
    description: 'ISBN number of the book',
    example: '978-0743273565',
  })
  @IsString()
  @IsOptional()
  isbn?: string;

  @ApiPropertyOptional({
    description: 'Year the book was published',
    example: 1925,
  })
  @IsNumber()
  @IsOptional()
  publishedYear?: number;

  @ApiPropertyOptional({
    description: 'Genre of the book',
    enum: BookGenre,
    default: BookGenre.FICTION,
    example: BookGenre.FICTION,
  })
  @IsEnum(BookGenre)
  @IsOptional()
  genre?: BookGenre;

  @ApiPropertyOptional({
    description: 'Description of the book',
    example:
      'A novel set in the Jazz Age that tells the story of Jay Gatsby and his unrequited love for Daisy Buchanan.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Book availability', default: true })
  @IsBoolean()
  @IsOptional()
  available?: boolean;
}
