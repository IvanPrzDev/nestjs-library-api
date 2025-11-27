import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BooksService } from './books.service';
import { AdminBooksController } from './controllers/admin-books.controller';
import { UserBooksController } from './controllers/user-books.controller';
import { BookSchema } from './entities/book.entity';
import { BooksRepository } from './books.repository';
import { AvailabilityModule } from 'src/availability/availability.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'Book', schema: BookSchema }]),
    AvailabilityModule,
  ],
  controllers: [AdminBooksController, UserBooksController],
  providers: [BooksService, BooksRepository],
  exports: [BooksService, BooksRepository],
})
export class BooksModule {}
