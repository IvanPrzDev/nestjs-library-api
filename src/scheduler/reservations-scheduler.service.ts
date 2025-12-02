import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ReservationsService } from '../reservations/reservations.service';

@Injectable()
export class ReservationsSchedulerService {
  private readonly logger = new Logger(ReservationsSchedulerService.name);

  constructor(private readonly reservationsService: ReservationsService) {}

  @Cron(CronExpression.EVERY_6_HOURS)
  async handleAutomaticReservationUpdates() {
    this.logger.log('Starting automatic reservation updates...');

    try {
      await this.reservationsService.cancelExpiredPending();

      await this.reservationsService.corruptOverdueConfirmed();

      this.logger.log('Automatic reservation updates completed');
    } catch (error) {
      this.logger.error('Error in automatic updates:', error);
    }
  }
}
