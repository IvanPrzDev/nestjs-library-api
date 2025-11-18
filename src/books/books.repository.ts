import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Book } from './entities/book.entity';
import { CreateBookDto, UpdateBookDto } from './dto/input';

@Injectable()
export class BooksRepository {
  constructor(@InjectModel(Book.name) private bookModel: Model<Book>) {}

  async createBook(createBookDto: CreateBookDto): Promise<Book> {
    const createdBook: Book = new this.bookModel(createBookDto);
    return createdBook.save();
  }

  async findAllBooks(): Promise<Book[]> {
    return this.bookModel.find().exec();
  }

  async findBookById(id: string): Promise<Book> {
    return this.bookModel.findById(id).exec();
  }

  async findBookByIsbn(isbn: string): Promise<Book> {
    return this.bookModel.findOne({ isbn }).exec();
  }

  async updateBook(id: string, updateData: UpdateBookDto): Promise<Book> {
    return this.bookModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();
  }
  // soft deleteBook
  // async removeBook(id: string): Promise<Book> {
  //   return this.bookModel
  //     .findByIdAndUpdate(id, { isAvailable: false }, { new: true })
  //     .exec();
  // }

  async deleteBook(id: string): Promise<void> {
    await this.bookModel.findByIdAndDelete(id).exec();
  }
}
