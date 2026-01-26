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

  async findAllBooksPaginated(
    page: number,
    limit: number,
  ): Promise<{ books: Book[]; total: number }> {
    const skip = (page - 1) * limit;

    const [books, total] = await Promise.all([
      this.bookModel
        .find()
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .exec(),
      this.bookModel.countDocuments().exec(),
    ]);

    return { books, total };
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

  async deleteBook(id: string): Promise<void> {
    await this.bookModel.findByIdAndDelete(id).exec();
  }

  async findMostReservedBooks(limit: number = 5): Promise<any[]> {
    return this.bookModel.aggregate([
      {
        $lookup: {
          from: 'reservations',
          let: { bookId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ['$bookId', { $toString: '$$bookId' }],
                },
              },
            },
          ],
          as: 'reservations',
        },
      },
      {
        $addFields: {
          reservationCount: { $size: '$reservations' },
        },
      },
      {
        $sort: { reservationCount: -1 },
      },
      {
        $limit: limit,
      },
      {
        $project: {
          reservations: 0,
        },
      },
    ]);
  }
}
