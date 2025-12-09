import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ReservationsService } from '../reservations/reservations.service';

@Injectable()
export class ReservationsSchedulerService {
  private readonly logger = new Logger(ReservationsSchedulerService.name);

  constructor(private readonly reservationsService: ReservationsService) {}

  @Cron('*/5 * * * *')
  async handleExpiredPendingReservations() {
    this.logger.log('Starting expired pending reservations cleanup...');

    try {
      await this.reservationsService.cancelExpiredPending();
      this.logger.log('Expired pending reservations cleanup completed');
    } catch (error) {
      this.logger.error('Error in expired pending cleanup:', error);
    }
  }

  @Cron('0 6 * * *')
  async handleOverdueConfirmedReservations() {
    this.logger.log('Starting overdue confirmed reservations corruption...');

    try {
      await this.reservationsService.corruptOverdueConfirmed();
      this.logger.log('Overdue confirmed reservations corruption completed');
    } catch (error) {
      this.logger.error('Error in overdue confirmed corruption:', error);
    }
  }
}
