import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReservationsRepository } from './reservations.repository';
import { CreateReservationDto, UpdateReservationDto } from './dto/input';
import { Reservation } from './entities/reservation.entity';
import { Types } from 'mongoose';
import { BooksService } from 'src/books/books.service';

@Injectable()
export class ReservationsService {
  constructor(
    private readonly reservationsRepository: ReservationsRepository,
    private readonly booksService: BooksService,
  ) {}

  async createReservation(
    createReservationDto: CreateReservationDto,
  ): Promise<Reservation> {
    return this.reservationsRepository.createReservation(createReservationDto);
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
