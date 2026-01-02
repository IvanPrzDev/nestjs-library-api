# NestJS Library API

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## Description

**WIP**
A REST API for library management built with NestJS. This project provides user authentication, role-based access control, complete CRUD operations for books and users, email notifications with HTML templates, and comprehensive book management features.

**Tech Stack:** NestJS, MongoDB, Mongoose, TypeScript, Docker, Handlebars, Nodemailer, Redis, BullMQ

## Features

- User registration with email confirmation
- JWT-based authentication and authorization
- Role-based access control (Admin/User)
- Password reset with email notifications
- User self-deactivation
- Complete book management system (CRUD operations)
- Book ISBN validation and duplicate prevention
- Admin-only book management endpoints
- User book browsing by id and list endpoints
- Reservation management system for administrators and users
- Book reservation CRUD operations with user and book filtering
- User reservation access with security validation
- User-specific reservation endpoints with role-based access
- Automatic reservation management with scheduled jobs
- Expired pending reservations cleanup (every 5 minutes)
- Overdue confirmed reservations corruption (daily at 6 AM)
- Email queue system with Redis and BullMQ for reliable delivery
- Automatic email retries and error handling
- HTML email templates with Handlebars
- Comprehensive E2E test coverage
- API documentation with Swagger

## Prerequisites

- Node.js v22.21.0
- Yarn
- Docker & Docker Compose
- Redis (included in docker-compose)

## Installation

1. Install dependencies:

```bash
yarn install
```

2. Configure environment variables:

- Copy and paste .env.example
- Rename to .env
- change values using recomendations

3. Start MongoDB and Redis with Docker:

```bash
docker compose up -d
```

4. Create admin user script:

```bash
yarn create-admin
```

5. Run the application:

```bash
# Development mode
yarn start:dev

# Production mode
yarn build
yarn start:prod
```

## API Documentation

The API includes Swagger documentation:

- **Swagger UI**: http://localhost:3000/api

The Swagger interface provides:

- Complete endpoint documentation
- Request/response schemas
- Authentication examples

## Available Scripts

```bash
# Development
yarn start:dev    # Development with hot-reload
yarn start        # Start application
yarn start:debug  # Start in debug mode

# Production
yarn build        # Build for production
yarn start:prod   # Run production build

# Code Quality
yarn lint         # Lint and fix code
yarn format       # Format code with Prettier

# Admin Management
yarn create-admin # Create admin user (requires .env configuration)
```

## Running Tests

```bash
# E2E Tests
yarn test:e2e     # Run end-to-end tests
yarn test:cov     # Run tests with coverage report

# Individual test files
yarn test:e2e test/users.e2e-spec.ts
yarn test:e2e test/auth.e2e-spec.ts
yarn test:e2e test/books.e2e-spec.ts
yarn test:e2e test/reservations/reservations.e2e-spec.ts
yarn test:e2e test/scheduler/reservations-scheduler.e2e-spec.ts
```

## Project Structure

```
src/
├── app.module.ts         # Main application module
├── main.ts              # Application entry point
├── config/              # Configuration files
│   └── queue.config.ts  # Queue configuration with environment variables
├── users/               # User management module
├── auth/                # Authentication module
├── books/               # Book management module
│   ├── controllers/     # Admin book CRUD and user book browsing
│   └── ...             # Book entities, services, DTOs
├── reservations/        # Reservation management module
│   ├── controllers/     # Admin reservation management and user reservations
│   └── ...             # Reservation entities, services, DTOs
├── scheduler/           # Automated tasks and cron jobs
│   └── ...             # Scheduled services for reservation management
├── queue/               # Email queue management with BullMQ
│   └── ...             # Queue services, processors, and configuration
├── mail/                # Email service with HTML templates
│   └── templates/       # Handlebars email templates
└── common/              # Shared utilities and guards
    ├── decorators/      # Custom decorators
    ├── exceptions/      # Exception filters
    ├── interceptors/    # Custom interceptors
    └── utils/           # Utility functions

test/
├── common/              # Test utilities and helpers
└── *.e2e-spec.ts        # End-to-end test suites

scripts/
└── create-admin.ts      # Admin user creation script
```
