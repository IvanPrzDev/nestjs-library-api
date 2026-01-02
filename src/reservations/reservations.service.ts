import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReservationsRepository } from './reservations.repository';
import {
  CreateReservationDto,
  UpdateReservationDto,
  QRDataDto,
} from './dto/input';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { Types } from 'mongoose';
import { BooksService } from 'src/books/books.service';
import { MailService } from 'src/mail/mail.service';
import { QueueService } from 'src/queue/queue.service';
import { UsersService } from 'src/users/users.service';
import { parseLibraryQRData } from 'src/common/utils/qr.utils';
import { UnavailableDatesResponseDto } from './dto/output/unavailable-dates-response.dto';

@Injectable()
export class ReservationsService {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly booksService: BooksService,
    private readonly mailService: MailService,
    private readonly queueService: QueueService,
    private readonly usersService: UsersService,
  ) {}

  async createReservation(
    createReservationDto: CreateReservationDto,
    userId: string,
  ): Promise<Reservation> {
    const { bookId, startDate, endDate } = createReservationDto;
    const userReservations = await this.findReservationsByUserId(userId);
    const hasCorruptedReservations = userReservations.some(
      (reservation) => reservation.status === ReservationStatus.CORRUPTED,
    );

    if (hasCorruptedReservations) {
      throw new BadRequestException(
        'Cannot create reservations. You have corrupted reservations that must be resolved first.',
      );
    }

    const book = await this.booksService.findBookById(bookId);
    if (!book.available) {
      throw new BadRequestException(
        book.availabilityReason || 'Book is not available.',
      );
    }

    const conflictingReservations =
      await this.reservationsRepository.findConflictingReservations(
        bookId,
        new Date(startDate),
        new Date(endDate),
      );

    if (conflictingReservations.length > 0) {
      throw new BadRequestException(
        'Book is not available for the selected dates.',
      );
    }

    const reservationData = {
      bookId,
      userId,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status: ReservationStatus.PENDING,
    };
    const reservation =
      await this.reservationsRepository.createReservation(reservationData);

    const user = await this.usersService.findOneUser(userId);

    const qrCode = await this.mailService.generateQRCode({
      reservationId: reservation.id,
      bookId: reservation.bookId,
      userId: reservation.userId,
    });

    await this.queueService.addReservationPendingEmail({
      email: user.email,
      firstName: user.firstName,
      bookTitle: book.title,
      bookAuthor: book.author,
      startDate: reservation.startDate.toLocaleDateString('es-ES'),
      endDate: reservation.endDate.toLocaleDateString('es-ES'),
      qrCode: qrCode,
    });

    return reservation;
  }

  findAllReservations(): Promise<Reservation[]> {
    return this.reservationsRepository.findAllReservations();
  }

  async findReservationById(id: string): Promise<Reservation> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format.');
    }
    const reservation =
      await this.reservationsRepository.findReservationById(id);
    if (!reservation) {
      throw new NotFoundException('Reservation not found.');
    }
    return reservation;
  }

  async findReservationsByUserId(userId: string): Promise<Reservation[]> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID format.');
    }
    return this.reservationsRepository.findReservationsByUserId(userId);
  }

  async findReservationsByBookId(bookId: string): Promise<Reservation[]> {
    await this.booksService.findBookById(bookId);
    return this.reservationsRepository.findReservationsByBookId(bookId);
  }

  async findReservationByIdAndUserId(
    id: string,
    userId: string,
  ): Promise<Reservation> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format.');
    }
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID format.');
    }
    const reservation =
      await this.reservationsRepository.findReservationByIdAndUserId(
        id,
        userId,
      );
    if (!reservation) {
      throw new NotFoundException('Reservation not found.');
    }
    return reservation;
  }

  async findReservationsByBookIdAndUserId(
    bookId: string,
    userId: string,
  ): Promise<Reservation[]> {
    await this.usersService.findOneUser(userId);
    await this.booksService.findBookById(bookId);
    return this.reservationsRepository.findReservationsByBookIdAndUserId(
      bookId,
      userId,
    );
  }

  async updateReservation(
    id: string,
    updateReservationDto: UpdateReservationDto,
  ): Promise<Reservation> {
    await this.findReservationById(id);
    return this.reservationsRepository.updateReservation(
      id,
      updateReservationDto,
    );
  }

  async confirmReservationByQR(qrDataDto: QRDataDto): Promise<Reservation> {
    const qrData = parseLibraryQRData(qrDataDto.qrData);

    const reservation = await this.findReservationById(qrData.reservationId);

    if (reservation.status !== ReservationStatus.PENDING) {
      throw new BadRequestException(
        `Only PENDING reservations can be confirmed.`,
      );
    }
    if (
      reservation.bookId !== qrData.bookId ||
      reservation.userId !== qrData.userId
    ) {
      throw new BadRequestException('QR code data does not match reservation');
    }

    const updatedReservation =
      await this.reservationsRepository.updateReservation(
        qrData.reservationId,
        { status: ReservationStatus.CONFIRMED },
      );

    const [book, user] = await Promise.all([
      this.booksService.findBookById(reservation.bookId),
      this.usersService.findOneUser(reservation.userId),
    ]);

    await this.queueService.addReservationConfirmedEmail({
      email: user.email,
      firstName: user.firstName,
      bookTitle: book.title,
      bookAuthor: book.author,
      startDate: reservation.startDate.toLocaleDateString('es-ES'),
      endDate: reservation.endDate.toLocaleDateString('es-ES'),
    });

    return updatedReservation;
  }

  async cancelReservation(id: string, reason?: string): Promise<Reservation> {
    const reservation = await this.findReservationById(id);

    if (
      reservation.status !== ReservationStatus.PENDING &&
      reservation.status !== ReservationStatus.CONFIRMED
    ) {
      throw new BadRequestException(
        `Only PENDING or CONFIRMED reservations can be cancelled.`,
      );
    }

    const updatedReservation =
      await this.reservationsRepository.updateReservation(id, {
        status: ReservationStatus.CANCELLED,
      });

    const [book, user] = await Promise.all([
      this.booksService.findBookById(reservation.bookId),
      this.usersService.findOneUser(reservation.userId),
    ]);

    await this.queueService.addReservationCancelledEmail({
      email: user.email,
      firstName: user.firstName,
      bookTitle: book.title,
      bookAuthor: book.author,
      startDate: reservation.startDate.toLocaleDateString('es-ES'),
      endDate: reservation.endDate.toLocaleDateString('es-ES'),
      reason: reason,
    });

    return updatedReservation;
  }

  async completeReservation(id: string): Promise<Reservation> {
    const reservation = await this.findReservationById(id);

    if (reservation.status !== ReservationStatus.CONFIRMED) {
      throw new BadRequestException(
        `Cannot complete reservation with status: ${reservation.status}. Only CONFIRMED reservations can be completed.`,
      );
    }

    const updatedReservation =
      await this.reservationsRepository.updateReservation(id, {
        status: ReservationStatus.COMPLETED,
      });

    const [book, user] = await Promise.all([
      this.booksService.findBookById(reservation.bookId),
      this.usersService.findOneUser(reservation.userId),
    ]);

    await this.queueService.addReservationCompletedEmail({
      email: user.email,
      firstName: user.firstName,
      bookTitle: book.title,
      bookAuthor: book.author,
      startDate: reservation.startDate.toLocaleDateString('es-ES'),
      endDate: reservation.endDate.toLocaleDateString('es-ES'),
    });

    return updatedReservation;
  }

  async removeReservation(id: string): Promise<void> {
    await this.findReservationById(id);
    return this.reservationsRepository.deleteReservation(id);
  }

  async cancelExpiredPending(): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 1);

    const expiredReservations =
      await this.reservationsRepository.findExpiredPendingReservations(
        cutoffDate,
      );

    for (const reservation of expiredReservations) {
      await this.cancelReservation(
        reservation.id as string,
        'Cancelación automática tras 24h de su reserva pendiente.',
      );
    }
  }

  async corruptOverdueConfirmed(): Promise<void> {
    const overdueReservations =
      await this.reservationsRepository.findOverdueReservations();

    for (const reservation of overdueReservations) {
      await this.reservationsRepository.updateReservation(
        reservation.id as string,
        {
          status: ReservationStatus.CORRUPTED,
        },
      );

      await this.booksService.updateBook(reservation.bookId, {
        available: false,
        availabilityReason: 'Libro retenido. Pendiente de devolución.',
      });

      const [book, user] = await Promise.all([
        this.booksService.findBookById(reservation.bookId),
        this.usersService.findOneUser(reservation.userId),
      ]);

      await this.queueService.addReservationCorruptedEmail({
        email: user.email,
        firstName: user.firstName,
        bookTitle: book.title,
        bookAuthor: book.author,
        endDate: reservation.endDate.toLocaleDateString('es-ES'),
      });
    }
  }

  async cancelUserReservation(
    id: string,
    userId: string,
  ): Promise<Reservation> {
    const reservation = await this.findReservationByIdAndUserId(id, userId);

    if (reservation.status !== ReservationStatus.PENDING) {
      throw new BadRequestException(
        'Only PENDING reservations can be cancelled by users.',
      );
    }

    return this.cancelReservation(id, 'Cancelado por el usuario.');
  }

  async getBookUnavailableDates(
    bookId: string,
  ): Promise<UnavailableDatesResponseDto[]> {
    const book = await this.booksService.findBookById(bookId);

    if (!book.available) {
      throw new BadRequestException(
        book.availabilityReason || 'Book is not available.',
      );
    }

    const futureReservations =
      await this.reservationsRepository.findFutureReservationsByBookIdAndStatus(
        bookId,
        [ReservationStatus.PENDING, ReservationStatus.CONFIRMED],
        new Date(),
      );

    return futureReservations.map((reservation) => ({
      startDate: reservation.startDate,
      endDate: reservation.endDate,
    }));
  }
}
