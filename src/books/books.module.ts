import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BooksService } from './books.service';
import { AdminBooksController } from './controllers/admin-books.controller';
import { BookSchema } from './entities/book.entity';
import { BooksRepository } from './books.repository';

@Module({
  imports: [MongooseModule.forFeature([{ name: 'Book', schema: BookSchema }])],
  controllers: [AdminBooksController],
  providers: [BooksService, BooksRepository],
})
export class BooksModule {}
