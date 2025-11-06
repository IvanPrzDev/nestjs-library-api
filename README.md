# NestJS Library API

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## Description

**Work in Progress** - A modern REST API for library management built with NestJS. This project is currently under active development and aims to provide a comprehensive library management system with user authentication, role-based access control, and complete CRUD operations.

**Tech Stack:** NestJS, MongoDB, Mongoose, TypeScript, Docker, Yarn

## Prerequisites

- Node.js v22.21.0
- Yarn
- Docker & Docker Compose

## Installation

1. Install dependencies:

```bash
yarn install
```

2. Configure environment variables:

- Copy and paste .env.example
- Rename to .env
- change values using recomendations

3. Start MongoDB with Docker:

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

(Api must be up)

## Available Scripts

```bash
# Development
yarn start:dev    # Development with hot-reload
yarn start        # Start application
yarn start:debug  # Start in debug mode

# Production
yarn build        # Build for production
yarn start:prod   # Run production build

# Testing
yarn test         # Run unit tests
yarn test:watch   # Run tests in watch mode
yarn test:cov     # Run tests with coverage report
yarn test:e2e     # Run end-to-end tests
yarn test:debug   # Run tests in debug mode

# Code Quality
yarn lint         # Lint and fix code
yarn format       # Format code with Prettier

# Admin Management
yarn create-admin # Create admin user (requires .env configuration)
```

## Running Tests

Requires test database setup:

```bash
# Setup test environment
cp .env .env.test  # Copy and modify for test database

# Run tests
yarn test:e2e
```

## Project Structure

```
src/
├── app.module.ts       # Main application module
├── main.ts            # Application entry point
├── users/             # User management module
├── auth/              # Authentication module
└── common/            # Shared utilities

scripts/
└── create-admin.ts    # Admin user creation script

test/
├── common/helpers/    # Test helper functions
└── *.e2e-spec.ts     # End-to-end tests
```
