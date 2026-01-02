import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { MailService } from '../mail/mail.service';
import { EmailJobDto } from './dto/email-job.dto';

@Processor('email')
export class QueueProcessor extends WorkerHost {
  private readonly logger = new Logger(QueueProcessor.name);

  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(job: Job<EmailJobDto, any, string>): Promise<any> {
    this.logger.log(`Processing email job: ${job.data.type} to ${job.data.to}`);

    try {
      await this.mailService.sendEmailFromQueue({
        to: job.data.to,
        subject: job.data.subject,
        template: job.data.template,
        context: job.data.context,
      });

      this.logger.log(
        `Email sent successfully: ${job.data.type} to ${job.data.to}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send email: ${job.data.type} to ${job.data.to}`,
        error,
      );
      throw error;
    }
  }
}
