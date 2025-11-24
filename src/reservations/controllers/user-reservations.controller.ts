import {
  Controller,
  Get,
  Param,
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
import { plainToInstance } from 'class-transformer';
import { Reservation } from '../entities/reservation.entity';
import { GetUser } from 'src/auth/decorators/get-user.decorator';
import {
  ApiGetAllUserReservations,
  ApiGetUserReservation,
  ApiGetUserReservationsByBook,
} from 'src/common/decorators/api-responses';

@ApiTags('user-reservations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.USER)
@UseInterceptors(AccessInterceptor)
@Controller('reservations')
export class UserReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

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
