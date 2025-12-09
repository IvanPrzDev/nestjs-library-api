import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CancelReservationDto {
  @ApiPropertyOptional({
    description: 'Reason for cancelling the reservation',
    example: 'No me está gustando el libro',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
