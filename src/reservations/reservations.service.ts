import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReservationsRepository } from './reservations.repository';
import { CreateReservationDto, UpdateReservationDto } from './dto/input';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { Types } from 'mongoose';
import { BooksService } from 'src/books/books.service';
import { AvailabilityService } from 'src/availability/availability.service';
import { MailService } from 'src/mail/mail.service';
import { UsersService } from 'src/users/users.service';

@Injectable()
export class ReservationsService {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly booksService: BooksService,
    private readonly availabilityService: AvailabilityService,
    private readonly mailService: MailService,
    private readonly usersService: UsersService,
  ) {}

  async createReservation(
    createReservationDto: CreateReservationDto,
    userId: string,
  ): Promise<Reservation> {
    const { bookId, startDate, endDate } = createReservationDto;

    const isAvailable = await this.availabilityService.checkBookAvailability(
      bookId,
      new Date(startDate),
      new Date(endDate),
    );
    if (!isAvailable) {
      throw new BadRequestException(
        'The book is not available for the selected dates.',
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

    const [book, user] = await Promise.all([
      this.booksService.findBookById(bookId),
      this.usersService.findOneUser(userId),
    ]);

    const qrCode = await this.mailService.generateQRCode({
      reservationId: reservation.id,
      bookId: reservation.bookId,
      userId: reservation.userId,
    });

    await this.mailService.sendReservationPending({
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
    if (!Types.ObjectId.isValid(bookId)) {
      throw new BadRequestException('Invalid book ID format.');
    }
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
    if (!Types.ObjectId.isValid(bookId)) {
      throw new BadRequestException('Invalid book ID format.');
    }
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID format.');
    }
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

  async removeReservation(id: string): Promise<void> {
    await this.findReservationById(id);
    return this.reservationsRepository.deleteReservation(id);
  }
}
