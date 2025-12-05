import { ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class UnavailableDatesResponseDto {
  @ApiPropertyOptional({
    description: 'Start date of the unavailable period',
    example: '2024-08-01T00:00:00.000Z',
    required: false,
  })
  @Expose()
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'End date of the unavailable period',
    example: '2024-08-15T00:00:00.000Z',
    required: false,
  })
  @Expose()
  endDate?: Date;

  @ApiPropertyOptional({
    description:
      'Reason why the book is unavailable (when book is not available)',
    example: 'En mantenimiento',
    required: false,
  })
  @Expose()
  reason?: string;

  @ApiPropertyOptional({
    description: 'User-friendly message explaining unavailability',
    example: 'Este libro no está disponible para reservas',
    required: false,
  })
  @Expose()
  message?: string;
}
