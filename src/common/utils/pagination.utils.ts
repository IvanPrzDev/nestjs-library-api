import { PaginationMeta } from '../interfaces/pagination-meta.interface';

export function calculatePaginationMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function calculateSkip(page: number, limit: number): number {
  return (page - 1) * limit;
}
