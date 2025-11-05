# NestJS Library API

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

## Description

A NestJS project with clear structure and main libraries imported. Built with Node.js LTS, MongoDB, and Docker for development.

**Tech Stack:** NestJS, MongoDB, Mongoose, TypeScript, Docker, Yarn

## Prerequisites

- Node.js LTS (v18+)
- Yarn
- Docker & Docker Compose

## Installation

1. Install dependencies:

```bash
yarn install
```

2. Configure environment variables in `.env`:

```env
MONGODB_URI="mongodb://localhost:27017/nestjs-library-api"
NODE_ENV=development
PORT=3000

# Admin user configuration
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="admin123"
```

3. Start MongoDB with Docker:

```bash
docker compose up -d
```

4. Create admin user:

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
