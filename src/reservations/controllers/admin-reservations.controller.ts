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
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ReservationsService } from '../reservations.service';
import {
  QRDataDto,
  UpdateReservationDto,
  CancelReservationDto,
} from '../dto/input';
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
  ApiConfirmReservationByQR,
  ApiCancelReservation,
  ApiCompleteReservation,
} from 'src/common/decorators/api-responses';

@ApiTags('admin-reservations')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@UseInterceptors(AccessInterceptor)
@Controller('admin/reservations')
export class AdminReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}
  @Get('/test-scheduler')
  async testScheduler() {
    await this.reservationsService.cancelExpiredPending();
    await this.reservationsService.corruptOverdueConfirmed();
    return { message: 'Scheduler test completed' };
  }

  @ApiConfirmReservationByQR()
  @HttpCode(HttpStatus.OK)
  @Post('confirm-qr')
  async confirmByQR(
    @Body() qrDataDto: QRDataDto,
  ): Promise<ReservationResponseDto> {
    const reservation =
      await this.reservationsService.confirmReservationByQR(qrDataDto);
    return plainToInstance(ReservationResponseDto, reservation);
  }

  @ApiCancelReservation()
  @Patch(':id/cancel')
  async cancelReservation(
    @Param('id') id: string,
    @Body() cancelReservationDto: CancelReservationDto,
  ): Promise<ReservationResponseDto> {
    const reservation = await this.reservationsService.cancelReservation(
      id,
      cancelReservationDto.reason,
    );
    return plainToInstance(ReservationResponseDto, reservation);
  }

  @ApiCompleteReservation()
  @Patch(':id/complete')
  async completeReservation(
    @Param('id') id: string,
  ): Promise<ReservationResponseDto> {
    const reservation = await this.reservationsService.completeReservation(id);
    return plainToInstance(ReservationResponseDto, reservation);
  }

  @ApiGetAllReservations()
  @Get()
  findAll() {
    return this.reservationsService.findAllReservations();
  }

  @ApiGetReservationById()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reservationsService.findReservationById(id);
  }

  @ApiGetReservationsByUserId()
  @Get('user/:userId')
  async findByUserId(
    @Param('userId') userId: string,
  ): Promise<ReservationResponseDto[]> {
    const reservations: Reservation[] =
      await this.reservationsService.findReservationsByUserId(userId);
    return reservations.map((reservation) =>
      plainToInstance(ReservationResponseDto, reservation),
    );
  }

  @ApiGetReservationsByBookId()
  @Get('book/:bookId')
  async findByBookId(
    @Param('bookId') bookId: string,
  ): Promise<ReservationResponseDto[]> {
    const reservations: Reservation[] =
      await this.reservationsService.findReservationsByBookId(bookId);
    return reservations.map((reservation) =>
      plainToInstance(ReservationResponseDto, reservation),
    );
  }

  @ApiUpdateReservation()
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateReservationDto: UpdateReservationDto,
  ) {
    return this.reservationsService.updateReservation(id, updateReservationDto);
  }

  @ApiRemoveReservation()
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.reservationsService.removeReservation(id);
  }
}
