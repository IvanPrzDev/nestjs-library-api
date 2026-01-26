import { ApiProperty } from '@nestjs/swagger';
import { BookResponseDto } from './bookResponse.dto';
import type { PaginationMeta } from 'src/common/interfaces/pagination-meta.interface';

export class PaginatedBooksResponseDto {
  @ApiProperty({
    description: 'Array of books',
    type: [BookResponseDto],
  })
  data: BookResponseDto[];

  @ApiProperty({
    description: 'Pagination metadata',
    example: {
      total: 150,
      page: 1,
      limit: 10,
      totalPages: 15,
      hasNextPage: true,
      hasPrevPage: false,
    },
  })
  meta: PaginationMeta;
}
