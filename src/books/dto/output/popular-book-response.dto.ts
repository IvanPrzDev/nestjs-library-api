import { BookResponseDto } from './bookResponse.dto';
import { ApiProperty } from '@nestjs/swagger';

export class PopularBookResponseDto extends BookResponseDto {
  @ApiProperty({
    description: 'Number of times this book has been reserved',
    example: 45,
  })
  reservationCount: number;
}
