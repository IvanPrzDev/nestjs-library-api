import { Module } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { AdminReservationsController } from './controllers/admin-reservations.controller';
import { UserReservationsController } from './controllers/user-reservations.controller';
import { ReservationsRepository } from './reservations.repository';
import { MongooseModule } from '@nestjs/mongoose';
import { Reservation, ReservationSchema } from './entities/reservation.entity';
import { Book, BookSchema } from 'src/books/entities/book.entity';
import { BooksModule } from 'src/books/books.module';
import { UsersModule } from 'src/users/users.module';
import { MailModule } from 'src/mail/mail.module';
import { QueueModule } from 'src/queue/queue.module';
import { BooksRepository } from 'src/books/books.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Reservation.name, schema: ReservationSchema },
      { name: Book.name, schema: BookSchema },
    ]),
    BooksModule,
    UsersModule,
    MailModule,
    QueueModule,
  ],
  controllers: [AdminReservationsController, UserReservationsController],
  providers: [ReservationsService, ReservationsRepository, BooksRepository],
  exports: [ReservationsService, ReservationsRepository],
})
export class ReservationsModule {}
