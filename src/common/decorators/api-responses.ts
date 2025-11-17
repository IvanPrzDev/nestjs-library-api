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
} from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/output/userResponse.dto';
import { AuthResponseDto } from '../../auth/dto/output/auth-response.dto';
import { BookResponseDto } from '../../books/dto/output/bookResponse.dto';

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
      summary: 'Get all books',
      description:
        'Retrieves a list of all books in the system. Only admins can access this endpoint.',
    }),
    ApiOkResponse({
      description: 'List of all books retrieved successfully.',
      type: [BookResponseDto],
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
      summary: 'Remove book (soft delete)',
      description:
        'Marks a book as unavailable (soft delete). Only admins can remove books.',
    }),
    ApiOkResponse({
      description: 'Book removed successfully.',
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
