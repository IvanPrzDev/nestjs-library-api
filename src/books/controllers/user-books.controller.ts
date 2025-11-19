import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { BooksService } from '../books.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from 'src/users/entities/user.entity';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guards';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { plainToInstance } from 'class-transformer';
import { BookResponseDto } from '../dto/output/bookResponse.dto';
import { Book } from '../entities/book.entity';
import {
  ApiGetAllBooks,
  ApiGetBook,
} from 'src/common/decorators/api-responses';

@ApiTags('users-books')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.USER)
@Controller('users/books')
export class UserBooksController {
  constructor(private readonly booksService: BooksService) {}

  @ApiGetAllBooks()
  @Get()
  async findAll(): Promise<BookResponseDto[]> {
    const books: Book[] = await this.booksService.findAllBooks();
    return books.map((book) => plainToInstance(BookResponseDto, book));
  }

  @ApiGetBook()
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<BookResponseDto> {
    const book: Book = await this.booksService.findBookById(id);
    return plainToInstance(BookResponseDto, book);
  }
}
