import { Module } from '@nestjs/common';
import { ReservationsSchedulerService } from './reservations-scheduler.service';
import { ReservationsModule } from '../reservations/reservations.module';

@Module({
  imports: [ReservationsModule],
  providers: [ReservationsSchedulerService],
  exports: [ReservationsSchedulerService],
})
export class SchedulerModule {}
