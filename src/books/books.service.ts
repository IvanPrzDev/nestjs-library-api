import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateBookDto, UpdateBookDto } from './dto/input';
import { BooksRepository } from './books.repository';
import { Book } from './entities/book.entity';
import { Types } from 'mongoose';

@Injectable()
export class BooksService {
  constructor(private readonly booksRepository: BooksRepository) {}

  async createBook(createBookDto: CreateBookDto): Promise<Book> {
    if (createBookDto.isbn) {
      const existingBook = await this.booksRepository.findBookByIsbn(
        createBookDto.isbn,
      );
      if (existingBook) {
        throw new ConflictException('A book with this ISBN already exists.');
      }
    }
    return this.booksRepository.createBook(createBookDto);
  }

  async findAllBooks(): Promise<Book[]> {
    return this.booksRepository.findAllBooks();
  }

  async findBookById(id: string): Promise<Book> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format.');
    }
    const book = await this.booksRepository.findBookById(id);
    if (!book) {
      throw new NotFoundException('Book not found.');
    }
    return book;
  }

  async findAllBooksPaginated(
    page: number,
    limit: number,
  ): Promise<{ books: Book[]; total: number }> {
    return this.booksRepository.findAllBooksPaginated(page, limit);
  }

  async findMostReservedBooks(limit: number = 5): Promise<Book[]> {
    return this.booksRepository.findMostReservedBooks(limit);
  }

  async updateBook(id: string, updateBookDto: UpdateBookDto): Promise<Book> {
    const book = await this.findBookById(id);
    if (updateBookDto.isbn && updateBookDto.isbn !== book.isbn) {
      const existingBook = await this.booksRepository.findBookByIsbn(
        updateBookDto.isbn,
      );
      if (existingBook) {
        throw new ConflictException('A book with this ISBN already exists.');
      }
    }
    return this.booksRepository.updateBook(id, updateBookDto);
  }

  async removeBook(id: string): Promise<void> {
    await this.findBookById(id);
    return this.booksRepository.deleteBook(id);
  }
}
