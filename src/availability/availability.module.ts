import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AvailabilityService } from './availability.service';
import { BooksRepository } from '../books/books.repository';
import { ReservationsRepository } from '../reservations/reservations.repository';
import { BookSchema } from '../books/entities/book.entity';
import { ReservationSchema } from '../reservations/entities/reservation.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Book', schema: BookSchema },
      { name: 'Reservation', schema: ReservationSchema }
    ])
  ],
  providers: [AvailabilityService, BooksRepository, ReservationsRepository],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
