import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  HttpCode,
} from '@nestjs/common';
import { ReservationsService } from '../reservations.service';
import { UpdateReservationDto } from '../dto/input';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guards';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { UserRole } from 'src/users/entities/user.entity';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { AccessInterceptor } from 'src/common/interceptors/access-control.interceptor';
import { ReservationResponseDto } from '../dto/output/reservationResponse.dto';
import { plainToInstance } from 'class-transformer';
import { Reservation } from '../entities/reservation.entity';
import {
  ApiGetAllReservations,
  ApiGetReservationById,
  ApiGetReservationsByUserId,
  ApiGetReservationsByBookId,
  ApiUpdateReservation,
  ApiRemoveReservation,
} from 'src/common/decorators/api-responses';

@ApiTags('admin-reservations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@UseInterceptors(AccessInterceptor)
@Controller('admin/reservations')
export class AdminReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Get()
  @ApiGetAllReservations()
  findAll() {
    return this.reservationsService.findAllReservations();
  }

  @Get(':id')
  @ApiGetReservationById()
  findOne(@Param('id') id: string) {
    return this.reservationsService.findReservationById(id);
  }

  @Get('user/:userId')
  @ApiGetReservationsByUserId()
  async findByUserId(
    @Param('userId') userId: string,
  ): Promise<ReservationResponseDto[]> {
    const reservations: Reservation[] =
      await this.reservationsService.findReservationsByUserId(userId);
    return reservations.map((reservation) =>
      plainToInstance(ReservationResponseDto, reservation),
    );
  }

  @Get('book/:bookId')
  @ApiGetReservationsByBookId()
  async findByBookId(
    @Param('bookId') bookId: string,
  ): Promise<ReservationResponseDto[]> {
    const reservations: Reservation[] =
      await this.reservationsService.findReservationsByBookId(bookId);
    return reservations.map((reservation) =>
      plainToInstance(ReservationResponseDto, reservation),
    );
  }

  @Patch(':id')
  @ApiUpdateReservation()
  update(
    @Param('id') id: string,
    @Body() updateReservationDto: UpdateReservationDto,
  ) {
    return this.reservationsService.updateReservation(id, updateReservationDto);
  }

  @Delete(':id')
  @ApiRemoveReservation()
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.reservationsService.removeReservation(id);
  }
}
