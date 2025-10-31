import { HttpException, HttpStatus } from '@nestjs/common';

// TODO: Expand this filter to handle different duplicate scenarios
export class DuplicateExceptionFilter extends HttpException {
  constructor() {
    super('Duplicate resource', HttpStatus.CONFLICT);
  }
}
