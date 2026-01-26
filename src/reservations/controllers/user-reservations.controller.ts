import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ReservationsService } from '../reservations.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guards';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { AccessInterceptor } from 'src/common/interceptors/access-control.interceptor';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UserRole } from 'src/users/entities/user.entity';
import { ReservationResponseDto } from '../dto/output/reservationResponse.dto';
import { UnavailableDatesResponseDto } from '../dto/output/unavailable-dates-response.dto';
import { plainToInstance } from 'class-transformer';
import { Reservation } from '../entities/reservation.entity';
import { GetUser } from 'src/auth/decorators/get-user.decorator';
import {
  ApiCancelUserReservation,
  ApiCreateReservation,
  ApiGetAllUserReservations,
  ApiGetUserReservation,
  ApiGetUserReservationsByBook,
  ApiGetBookAvailability,
} from 'src/common/decorators/api-responses';
import { CreateReservationDto } from '../dto/input';

@ApiTags('user-reservations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.USER)
@UseInterceptors(AccessInterceptor)
@Controller('reservations')
export class UserReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @ApiGetBookAvailability()
  @Get('availability/:bookId')
  async getBookAvailability(
    @Param('bookId') bookId: string,
  ): Promise<UnavailableDatesResponseDto[]> {
    const data = await this.reservationsService.getBookUnavailableDates(bookId);
    return plainToInstance(UnavailableDatesResponseDto, data);
  }

  @ApiCreateReservation()
  @Post()
  async create(
    @Body() createReservationDto: CreateReservationDto,
    @GetUser('_id') userId: string,
  ): Promise<ReservationResponseDto> {
    const reservation = await this.reservationsService.createReservation(
      createReservationDto,
      userId,
    );
    return plainToInstance(ReservationResponseDto, reservation);
  }

  @ApiCancelUserReservation()
  @Patch(':id/cancel')
  async cancelOwnReservation(
    @Param('id') id: string,
    @GetUser('_id') userId: string,
    @Body('reason') reason?: string,
  ): Promise<ReservationResponseDto> {
    const reservation = await this.reservationsService.cancelUserReservation(
      id,
      userId,
      reason,
    );
    return plainToInstance(ReservationResponseDto, reservation);
  }

  @ApiGetAllUserReservations()
  @Get()
  async findAllByUser(
    @GetUser('_id') userId: string,
  ): Promise<ReservationResponseDto[]> {
    const reservations: Reservation[] =
      await this.reservationsService.findReservationsByUserId(userId);
    return reservations.map((reservation) =>
      plainToInstance(ReservationResponseDto, reservation),
    );
  }

  @ApiGetUserReservation()
  @Get(':id')
  async findOneByUser(
    @Param('id') id: string,
    @GetUser('_id') userId: string,
  ): Promise<ReservationResponseDto> {
    const reservation: Reservation =
      await this.reservationsService.findReservationByIdAndUserId(id, userId);
    return plainToInstance(ReservationResponseDto, reservation);
  }

  @ApiGetUserReservationsByBook()
  @Get('book/:bookId')
  async findByBookAndUser(
    @Param('bookId') bookId: string,
    @GetUser('_id') userId: string,
  ): Promise<ReservationResponseDto[]> {
    const reservations: Reservation[] =
      await this.reservationsService.findReservationsByBookIdAndUserId(
        bookId,
        userId,
      );
    return reservations.map((reservation) =>
      plainToInstance(ReservationResponseDto, reservation),
    );
  }
}
