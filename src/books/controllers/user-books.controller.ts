import { Controller, Get, Param } from '@nestjs/common';
import { BooksService } from '../books.service';
import { ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { BookResponseDto } from '../dto/output/bookResponse.dto';
import { Book } from '../entities/book.entity';
import {
  ApiGetAllBooks,
  ApiGetBook,
} from 'src/common/decorators/api-responses';

@ApiTags('users-books')
@Controller('books')
export class UserBooksController {
  constructor(private readonly booksService: BooksService) {}

  // TODO : pagination to be implemented later
  @ApiGetAllBooks()
  @Get()
  async findAll(): Promise<BookResponseDto[]> {
    const books: Book[] = await this.booksService.findAllBooks();
    return books.map((book) => plainToInstance(BookResponseDto, book));
  }

  @ApiGetBook()
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<BookResponseDto> {
    const book = await this.booksService.findBookById(id);
    return plainToInstance(BookResponseDto, book);
  }
}
