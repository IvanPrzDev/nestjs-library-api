import { Injectable, NotFoundException } from '@nestjs/common';
import { BooksRepository } from '../books/books.repository';
import { ReservationsRepository } from '../reservations/reservations.repository';
import {
  ReservationStatus,
  Reservation,
} from '../reservations/entities/reservation.entity';
import { BookResponseDto } from '../books/dto/output/bookResponse.dto';

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly booksRepository: BooksRepository,
    private readonly reservationsRepository: ReservationsRepository,
  ) {}

  async getBookAvailability(bookId: string): Promise<BookResponseDto> {
    const book = await this.booksRepository.findBookById(bookId);
    if (!book) {
      throw new NotFoundException('Book not found.');
    }

    const unavailablePeriods =
      await this.reservationsRepository.findReservationsByBookIdAndStatus(
        bookId,
        [ReservationStatus.PENDING, ReservationStatus.CONFIRMED],
      );

    const sortedPeriods = unavailablePeriods.sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );

    const hasActiveReservations = unavailablePeriods.length > 0;
    const isBookPhysicallyAvailable = book.available;
    const isFullyAvailable =
      isBookPhysicallyAvailable && !hasActiveReservations;

    let reasonUnavailable: string | null = null;
    if (!isBookPhysicallyAvailable) {
      reasonUnavailable = 'MAINTENANCE';
    } else if (hasActiveReservations) {
      reasonUnavailable = 'RESERVED';
    }

    return {
      _id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      publishedYear: book.publishedYear,
      genre: book.genre,
      description: book.description,
      available: book.available,
      createdAt: (book as any).createdAt,
      updatedAt: (book as any).updatedAt,
      isAvailable: isFullyAvailable,
      reasonUnavailable,
      physicallyAvailable: isBookPhysicallyAvailable,
      unavailablePeriods: sortedPeriods.map((res) => ({
        startDate: res.startDate,
        endDate: res.endDate,
        status: res.status,
      })),
      nextAvailableDate: isBookPhysicallyAvailable
        ? this.calculateNextAvailableDate(sortedPeriods)
        : null,
      maintenanceStatus: isBookPhysicallyAvailable ? 'NONE' : 'ACTIVE',
    };
  }

  async checkBookAvailability(
    bookId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<boolean> {
    const book = await this.booksRepository.findBookById(bookId);
    if (!book) {
      throw new NotFoundException('Book not found.');
    }

    if (!book.available) {
      return false;
    }

    const conflictingReservations =
      await this.reservationsRepository.findConflictingReservations(
        bookId,
        startDate,
        endDate,
      );

    return conflictingReservations.length === 0;
  }

  private calculateNextAvailableDate(reservations: Reservation[]): Date {
    if (reservations.length === 0) {
      return new Date();
    }

    const now = new Date();
    const latestEndDate = reservations
      .filter((res) => new Date(res.endDate) >= now)
      .sort(
        (a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime(),
      )[0];

    if (!latestEndDate) {
      return new Date();
    }

    const nextDay = new Date(latestEndDate.endDate);
    nextDay.setDate(nextDay.getDate() + 1);
    return nextDay;
  }
}
