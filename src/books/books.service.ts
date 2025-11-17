import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateBookDto, UpdateBookDto } from './dto/input';
import { BooksRepository } from './books.repository';
import { Book } from './entities/book.entity';

@Injectable()
export class BooksService {
  constructor(private readonly booksRepository: BooksRepository) {}

  async createBook(createBookDto: CreateBookDto): Promise<Book> {
    if (createBookDto.isbn) {
      const existingBook = await this.booksRepository.findBookByIsbn(
        createBookDto.isbn,
      );
      if (existingBook) {
        throw new BadRequestException('A book with this ISBN already exists.');
      }
    }
    return this.booksRepository.createBook(createBookDto);
  }

  async findAllBooks(): Promise<Book[]> {
    return this.booksRepository.findAllBooks();
  }

  async findBookById(id: string): Promise<Book> {
    const book = await this.booksRepository.findBookById(id);
    if (!book) {
      throw new NotFoundException('Book not found.');
    }
    return book;
  }

  async updateBook(id: string, updateBookDto: UpdateBookDto): Promise<Book> {
    const book = await this.booksRepository.findBookById(id);
    if (updateBookDto.isbn && updateBookDto.isbn !== book.isbn) {
      const existingBook = await this.booksRepository.findBookByIsbn(
        updateBookDto.isbn,
      );
      if (existingBook) {
        throw new BadRequestException('A book with this ISBN already exists.');
      }
    }
    return this.booksRepository.updateBook(id, updateBookDto);
  }

  async removeBook(id: string): Promise<Book> {
    const book: Book = await this.findBookById(id);

    if (!book.id) {
      throw new NotFoundException('Book not found.');
    }
    if (!book.isAvailable) {
      throw new BadRequestException('Book is already unavailable.');
    }

    return this.booksRepository.removeBook(id);
  }
}
