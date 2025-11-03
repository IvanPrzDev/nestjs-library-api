import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { MongoServerError } from 'mongodb';

@Catch(MongoServerError)
export class DbExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('DbExceptionFilter');

  catch(exception: MongoServerError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Duplicate key error code 11000
    if (exception.code === 11000) {
      const badRequestException = new BadRequestException(
        `Email already exists in db`,
      );

      response.status(400).json({
        statusCode: 400,
        message: badRequestException.message,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
      return;
    }
    this.logger.error(exception);

    const serverError = new InternalServerErrorException(
      'Unexpected error - check server logs',
    );

    response.status(500).json({
      statusCode: 500,
      message: serverError.message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
