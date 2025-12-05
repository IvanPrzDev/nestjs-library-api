import { InjectModel } from '@nestjs/mongoose';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { CreateReservationDto, UpdateReservationDto } from './dto/input';

@Injectable()
export class ReservationsRepository {
  constructor(
    @InjectModel(Reservation.name) private reservationModel: Model<Reservation>,
  ) {}

  async createReservation(
    createReservationDto: CreateReservationDto,
  ): Promise<Reservation> {
    const createdReservation: Reservation = new this.reservationModel(
      createReservationDto,
    );
    return createdReservation.save();
  }

  async findAllReservations(): Promise<Reservation[]> {
    return this.reservationModel.find().exec();
  }

  async findReservationById(id: string): Promise<Reservation> {
    return this.reservationModel.findById(id).exec();
  }

  async findReservationsByUserId(userId: string): Promise<Reservation[]> {
    return this.reservationModel.find({ userId }).exec();
  }

  async findReservationsByBookId(bookId: string): Promise<Reservation[]> {
    return this.reservationModel.find({ bookId }).exec();
  }

  async findReservationByIdAndUserId(
    id: string,
    userId: string,
  ): Promise<Reservation> {
    return this.reservationModel.findOne({ _id: id, userId }).exec();
  }

  async findReservationsByBookIdAndUserId(
    bookId: string,
    userId: string,
  ): Promise<Reservation[]> {
    return this.reservationModel.find({ bookId, userId }).exec();
  }

  async updateReservation(
    id: string,
    updateData: UpdateReservationDto,
  ): Promise<Reservation> {
    return this.reservationModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();
  }

  async findConflictingReservations(
    bookId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Reservation[]> {
    return this.reservationModel
      .find({
        bookId,
        status: {
          $in: [ReservationStatus.PENDING, ReservationStatus.CONFIRMED],
        },
        $or: [{ startDate: { $lte: endDate }, endDate: { $gte: startDate } }],
      })
      .exec();
  }

  async findReservationsByBookIdAndStatus(
    bookId: string,
    status: ReservationStatus[],
  ): Promise<Reservation[]> {
    return this.reservationModel
      .find({ bookId, status: { $in: status } })
      .exec();
  }

  async findFutureReservationsByBookIdAndStatus(
    bookId: string,
    status: ReservationStatus[],
    fromDate: Date,
  ): Promise<Reservation[]> {
    return this.reservationModel
      .find({
        bookId,
        status: { $in: status },
        endDate: { $gte: fromDate },
      })
      .exec();
  }

  async findExpiredPendingReservations(
    cutoffDate: Date,
  ): Promise<Reservation[]> {
    return this.reservationModel
      .find({
        status: ReservationStatus.PENDING,
        createdAt: { $lt: cutoffDate },
      })
      .exec();
  }

  async findOverdueReservations(): Promise<Reservation[]> {
    return this.reservationModel
      .find({
        status: ReservationStatus.CONFIRMED,
        endDate: { $lt: new Date() },
      })
      .exec();
  }

  async deleteReservation(id: string): Promise<void> {
    await this.reservationModel.findByIdAndDelete(id).exec();
  }
}
