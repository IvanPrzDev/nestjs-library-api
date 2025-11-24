import { Module } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { AdminReservationsController } from './controllers/admin-reservations.controller';
import { UserReservationsController } from './controllers/user-reservations.controller';
import { ReservationsRepository } from './reservations.repository';
import { MongooseModule } from '@nestjs/mongoose';
import { Reservation, ReservationSchema } from './entities/reservation.entity';
import { BooksModule } from 'src/books/books.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Reservation.name, schema: ReservationSchema },
    ]),
    BooksModule,
  ],
  controllers: [AdminReservationsController, UserReservationsController],
  providers: [ReservationsService, ReservationsRepository],
  exports: [ReservationsService, ReservationsRepository],
})
export class ReservationsModule {}
