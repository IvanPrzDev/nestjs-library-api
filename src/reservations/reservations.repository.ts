import { InjectModel } from '@nestjs/mongoose';
import { Reservation } from './entities/reservation.entity';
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

  async deleteReservation(id: string): Promise<void> {
    await this.reservationModel.findByIdAndDelete(id).exec();
  }
}
