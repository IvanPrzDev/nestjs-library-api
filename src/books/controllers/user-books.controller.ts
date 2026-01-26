import { Controller, Get, Param, Query } from '@nestjs/common';
import { BooksService } from '../books.service';
import { ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { BookResponseDto } from '../dto/output/bookResponse.dto';
import { PopularBookResponseDto } from '../dto/output/popular-book-response.dto';
import {
  ApiGetAllBooks,
  ApiGetBook,
} from 'src/common/decorators/api-responses';
import { PaginationQueryDto } from 'src/common/dto/pagination-query.dto';
import { PaginatedBooksResponseDto } from '../dto/output/paginated-books-response.dto';
import { calculatePaginationMeta } from 'src/common/utils/pagination.utils';

@ApiTags('users-books')
@Controller('books')
export class UserBooksController {
  constructor(private readonly booksService: BooksService) {}

  @ApiGetAllBooks()
  @Get()
  async findAll(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedBooksResponseDto> {
    const { page = 1, limit = 10 } = paginationQuery;

    const { books, total } = await this.booksService.findAllBooksPaginated(
      page,
      limit,
    );

    return {
      data: books.map((book) => plainToInstance(BookResponseDto, book)),
      meta: calculatePaginationMeta(total, page, limit),
    };
  }

  @Get('popular')
  async findPopular(
    @Query('limit') limit?: number,
  ): Promise<PopularBookResponseDto[]> {
    const books = await this.booksService.findMostReservedBooks(limit || 5);
    return books.map((book) => plainToInstance(PopularBookResponseDto, book));
  }

  @ApiGetBook()
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<BookResponseDto> {
    const book = await this.booksService.findBookById(id);
    return plainToInstance(BookResponseDto, book);
  }
}
