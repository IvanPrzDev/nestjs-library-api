import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import {
  ApiCreateBook,
  ApiGetAllBooks,
  ApiGetBook,
  ApiUpdateBook,
  ApiRemoveBook,
} from '../../common/decorators/api-responses';
import { BooksService } from '../books.service';
import { CreateBookDto, UpdateBookDto } from '../dto/input';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guards';
import { UserRole } from '../../users/entities/user.entity';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { AccessInterceptor } from '../../common/interceptors/access-control.interceptor';
import { BookResponseDto } from '../dto/output/bookResponse.dto';
import { plainToInstance } from 'class-transformer';
import { Book } from '../entities/book.entity';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PaginatedBooksResponseDto } from '../dto/output/paginated-books-response.dto';
import { calculatePaginationMeta } from '../../common/utils/pagination.utils';

@ApiTags('admin-books')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@UseInterceptors(AccessInterceptor)
@Controller('admin/books')
export class AdminBooksController {
  constructor(private readonly booksService: BooksService) {}

  @ApiCreateBook()
  @Post()
  async create(@Body() createBookDto: CreateBookDto): Promise<BookResponseDto> {
    const book: Book = await this.booksService.createBook(createBookDto);
    return plainToInstance(BookResponseDto, book);
  }

  @ApiGetAllBooks()
  @Get()
  async findAll(
    @Query() paginationQuery: PaginationQueryDto,
  ): Promise<PaginatedBooksResponseDto> {
    const { page, limit } = paginationQuery;

    const { books, total } = await this.booksService.findAllBooksPaginated(
      page,
      limit,
    );

    return {
      data: books.map((book) => plainToInstance(BookResponseDto, book)),
      meta: calculatePaginationMeta(total, page, limit),
    };
  }

  @ApiGetBook()
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<BookResponseDto> {
    const book: Book = await this.booksService.findBookById(id);
    return plainToInstance(BookResponseDto, book);
  }

  @ApiUpdateBook()
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateBookDto: UpdateBookDto,
  ): Promise<BookResponseDto> {
    const book: Book = await this.booksService.updateBook(id, updateBookDto);
    return plainToInstance(BookResponseDto, book);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiRemoveBook()
  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    await this.booksService.removeBook(id);
  }
}
