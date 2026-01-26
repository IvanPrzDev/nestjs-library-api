import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiNoContentResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/output/userResponse.dto';
import { AuthResponseDto } from '../../auth/dto/output/auth-response.dto';
import { BookResponseDto } from '../../books/dto/output/bookResponse.dto';
import { PaginatedBooksResponseDto } from '../../books/dto/output/paginated-books-response.dto';
import { ReservationResponseDto } from '../../reservations/dto/output/reservationResponse.dto';
import { UnavailableDatesResponseDto } from '../../reservations/dto/output/unavailable-dates-response.dto';

const commonErrorSchema = {
  type: 'object',
  properties: {
    statusCode: { type: 'number' },
    message: { type: 'string' },
    timestamp: { type: 'string', example: '2023-01-01T00:00:00.000Z' },
    path: { type: 'string' },
  },
};

export const ApiCommonResponses = () =>
  applyDecorators(
    ApiUnauthorizedResponse({
      description: 'Invalid or missing JWT token',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 401 },
          message: { type: 'string', example: 'Invalid credentials' },
        },
      },
    }),
    ApiForbiddenResponse({
      description: 'Access denied',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 403 },
          message: { type: 'string', example: 'Access denied' },
        },
      },
    }),
  );

export const ApiCreateUser = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Create a new user',
      description:
        'Creates a new user in the system. Only admins can create users.',
    }),
    ApiCreatedResponse({
      description: 'User has been successfully created.',
      type: UserResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Validation error or email already exists',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Email already exists' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetAllUsers = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get all users',
      description:
        'Retrieves a list of all users in the system. Only admins can access this endpoint.',
    }),
    ApiOkResponse({
      description: 'List of all users retrieved successfully.',
      type: [UserResponseDto],
    }),
    ApiCommonResponses(),
  );

export const ApiGetUser = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get user by ID',
      description:
        'Retrieves a specific user by ID. Admins can see any user, regular users can only see their own profile.',
    }),
    ApiOkResponse({
      description: 'User retrieved successfully.',
      type: UserResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Invalid user ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid ID format' },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'User not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'User with ID 123 not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiUpdateUser = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Update user',
      description:
        'Updates user information. Admins can update any user, regular users can only update their own profile.',
    }),
    ApiOkResponse({
      description: 'User updated successfully.',
      type: UserResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Validation error or email already exists',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Email already exists' },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'User not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'User with ID 123 not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiRemoveUser = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Deactivate user',
      description:
        'Deactivates a user (soft delete). Only admins can deactivate users.',
    }),
    ApiNoContentResponse({
      description: 'User deactivated successfully.',
    }),
    ApiNotFoundResponse({
      description: 'User not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'User with ID 123 not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiLogin = () =>
  applyDecorators(
    ApiOperation({
      summary: 'User login',
      description: 'Authenticates a user and returns a JWT access token.',
    }),
    ApiCreatedResponse({
      description: 'Login successful, access token returned.',
      type: AuthResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Validation error',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Validation failed' },
        },
      },
    }),
    ApiUnauthorizedResponse({
      description: 'Invalid credentials',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 401 },
          message: { type: 'string', example: 'Invalid credentials' },
        },
      },
    }),
    ApiForbiddenResponse({
      description: 'Account is deactivated',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 403 },
          message: { type: 'string', example: 'Account is deactivated' },
        },
      },
    }),
  );

export const ApiCreateBook = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Create a new book',
      description:
        'Creates a new book in the system. Only admins can create books.',
    }),
    ApiCreatedResponse({
      description: 'Book has been successfully created.',
      type: BookResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Validation error or ISBN already exists',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: {
            type: 'string',
            example: 'Book with this ISBN already exists',
          },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetAllBooks = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get all books with pagination',
      description: 'Retrieves a paginated list of all books in the system.',
    }),
    ApiOkResponse({
      description: 'Paginated list of books retrieved successfully.',
      type: PaginatedBooksResponseDto,
    }),
    ApiQuery({
      name: 'page',
      required: false,
      type: Number,
      description: 'Page number (default: 1)',
      example: 1,
    }),
    ApiQuery({
      name: 'limit',
      required: false,
      type: Number,
      description: 'Items per page (default: 10, max: 100)',
      example: 10,
    }),
    ApiCommonResponses(),
  );

export const ApiGetBook = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get book by ID',
      description:
        'Retrieves a specific book by ID. Only admins can access this endpoint.',
    }),
    ApiOkResponse({
      description: 'Book retrieved successfully.',
      type: BookResponseDto,
    }),
    ApiNotFoundResponse({
      description: 'Book not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Book not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiUpdateBook = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Update book',
      description: 'Updates book information. Only admins can update books.',
    }),
    ApiOkResponse({
      description: 'Book updated successfully.',
      type: BookResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Validation error or ISBN already exists',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: {
            type: 'string',
            example: 'Book with this ISBN already exists',
          },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Book not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Book not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiRemoveBook = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Remove book (hard delete)',
      description: 'Only admins can remove books.',
    }),
    ApiNoContentResponse({
      description: 'Book removed successfully.',
    }),
    ApiNotFoundResponse({
      description: 'Book not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Book not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetAllReservations = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get all reservations',
      description:
        'Retrieves a list of all reservations in the system. Only admins can access this endpoint.',
    }),
    ApiOkResponse({
      description: 'List of all reservations retrieved successfully.',
      type: [ReservationResponseDto],
    }),
    ApiCommonResponses(),
  );

export const ApiGetReservationById = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get reservation by ID',
      description:
        'Retrieves a specific reservation by ID. Only admins can access this endpoint.',
    }),
    ApiOkResponse({
      description: 'Reservation retrieved successfully.',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Invalid reservation ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid ID format' },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetReservationsByUserId = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get reservations by user ID',
      description:
        'Retrieves all reservations for a specific user. Only admins can access this endpoint.',
    }),
    ApiOkResponse({
      description: 'User reservations retrieved successfully.',
      type: [ReservationResponseDto],
    }),
    ApiBadRequestResponse({
      description: 'Invalid user ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid user ID format' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetReservationsByBookId = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get reservations by book ID',
      description:
        'Retrieves all reservations for a specific book. Only admins can access this endpoint.',
    }),
    ApiOkResponse({
      description: 'Book reservations retrieved successfully.',
      type: [ReservationResponseDto],
    }),
    ApiBadRequestResponse({
      description: 'Invalid book ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid book ID format' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiUpdateReservation = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Update reservation',
      description:
        'Updates reservation information. Only admins can update reservations.',
    }),
    ApiOkResponse({
      description: 'Reservation updated successfully.',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Validation error or invalid ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid ID format' },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiRemoveReservation = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Remove reservation',
      description:
        'Deletes a reservation from the system. Only admins can remove reservations.',
    }),
    ApiNoContentResponse({
      description: 'Reservation removed successfully.',
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetAllUserReservations = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get all reservations for authenticated user',
      description:
        'Retrieves all reservations for the authenticated user. Users can only access their own reservations.',
    }),
    ApiOkResponse({
      description: 'User reservations retrieved successfully.',
      type: [ReservationResponseDto],
    }),
    ApiCommonResponses(),
  );

export const ApiGetUserReservation = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get specific reservation for authenticated user',
      description:
        'Retrieves a specific reservation by ID for the authenticated user. Users can only access their own reservations.',
    }),
    ApiOkResponse({
      description: 'User reservation retrieved successfully.',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Invalid reservation ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid ID format.' },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found.' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetUserReservationsByBook = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get reservations by book for authenticated user',
      description:
        'Retrieves all reservations for a specific book for the authenticated user. Users can only access their own reservations.',
    }),
    ApiOkResponse({
      description: 'User book reservations retrieved successfully.',
      type: [ReservationResponseDto],
    }),
    ApiBadRequestResponse({
      description: 'Invalid book ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid book ID format.' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiCreateReservation = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Create a new reservation',
      description:
        'Creates a new reservation for the authenticated user. The book must be available for the selected dates.',
    }),
    ApiCreatedResponse({
      description: 'Reservation created successfully.',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'Book not available for selected dates or validation error',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: {
            type: 'string',
            example: 'The book is not available for the selected dates.',
          },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiConfirmReservationByQR = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Confirm reservation using QR code',
      description:
        'Librarian scans user QR code to confirm book pickup. Changes status from PENDING to CONFIRMED and sends pickup confirmation email.',
    }),
    ApiOkResponse({
      description: 'Reservation confirmed successfully',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'Invalid QR code, reservation not found, or reservation cannot be confirmed (wrong status)',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: {
            type: 'string',
            example: 'Only PENDING reservations can be confirmed.',
          },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiCancelReservation = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Cancel reservation',
      description:
        'Cancels a reservation manually. Can cancel PENDING or CONFIRMED reservations. Sends cancellation notification email to user.',
    }),
    ApiOkResponse({
      description: 'Reservation cancelled successfully',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'Invalid reservation ID, reservation cannot be cancelled, or reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: {
            type: 'string',
            example: 'Only PENDING or CONFIRMED reservations can be cancelled.',
          },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );
export const ApiCompleteReservation = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Complete reservation (book returned)',
      description:
        'Marks a reservation as completed when user returns the book. Changes status from CONFIRMED to COMPLETED and sends thank you email.',
    }),
    ApiOkResponse({
      description: 'Reservation completed successfully',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'Invalid reservation ID or reservation cannot be completed (wrong status)',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: {
            type: 'string',
            example: 'Only CONFIRMED reservations can be completed.',
          },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiCancelUserReservation = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Cancel own reservation',
      description:
        'Allows users to cancel their own PENDING reservations. Only the owner of the reservation can cancel it.',
    }),
    ApiOkResponse({
      description: 'Reservation cancelled successfully',
      type: ReservationResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'Invalid reservation ID or only PENDING reservations can be cancelled by users',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: {
            type: 'string',
            example: 'Only PENDING reservations can be cancelled by users.',
          },
        },
      },
    }),
    ApiNotFoundResponse({
      description: 'Reservation not found',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 404 },
          message: { type: 'string', example: 'Reservation not found' },
        },
      },
    }),
    ApiCommonResponses(),
  );

export const ApiGetBookAvailability = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Get book availability',
      description:
        'Retrieves the unavailable dates for a specific book. Returns periods when the book is reserved (PENDING or CONFIRMED status).',
    }),
    ApiOkResponse({
      description: 'Book availability retrieved successfully.',
      type: [UnavailableDatesResponseDto],
    }),
    ApiBadRequestResponse({
      description: 'Invalid book ID format',
      schema: {
        ...commonErrorSchema,
        properties: {
          ...commonErrorSchema.properties,
          statusCode: { type: 'number', example: 400 },
          message: { type: 'string', example: 'Invalid book ID format.' },
        },
      },
    }),
    ApiCommonResponses(),
  );
