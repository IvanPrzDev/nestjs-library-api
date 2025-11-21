import { Module } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { AdminReservationsController } from './controllers/admin-reservations.controller';
import { ReservationsRepository } from './reservations.repository';
import { MongooseModule } from '@nestjs/mongoose';
import { Reservation, ReservationSchema } from './entities/reservation.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Reservation.name, schema: ReservationSchema },
    ]),
  ],
  controllers: [AdminReservationsController],
  providers: [ReservationsService, ReservationsRepository],
  exports: [ReservationsService, ReservationsRepository],
})
export class ReservationsModule {}
