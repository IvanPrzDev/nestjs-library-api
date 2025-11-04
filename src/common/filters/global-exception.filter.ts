import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { MongoServerError } from 'mongodb';

@Catch() // Catch all exceptions
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('GlobalExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string;

    // 1. NestJS HTTP errors (HttpException and subclasses)
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else {
        message = (exceptionResponse as any).message || exception.message;
      }
    }
    // 2. MongoDB errors
    else if (exception instanceof MongoServerError) {
      if (exception.code === 11000) {
        status = HttpStatus.BAD_REQUEST;
        const field = exception.keyValue?.email ? 'email' : 'field';
        message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
      } else {
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        message = 'Database operation failed';
        this.logger.error(
          `MongoDB Error: ${exception.message}`,
          exception.stack,
        );
      }
    }
    // 3. Unhandled errors
    else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Internal server error';
      this.logger.error(
        `Unhandled exception: ${(exception as Error)?.message || 'Unknown error'}`,
        (exception as Error)?.stack,
      );
    }

    // Uniform response for all errors
    const responseBody = {
      statusCode: status,
      message: message,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    response.status(status).json(responseBody);
  }
}
