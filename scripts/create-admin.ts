#!/usr/bin/env ts-node
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { UsersService } from '../src/users/users.service';
import { UserRole } from '../src/users/entities/user.entity';

async function createAdminUser(): Promise<void> {
  let app;

  try {
    Logger.log('Initializing NestJS application...');

    app = await NestFactory.createApplicationContext(AppModule);

    Logger.log('Getting UsersService...');
    const usersService = app.get(UsersService);

    Logger.log('Creating admin user...');

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      Logger.warn(
        'ADMIN_EMAIL or ADMIN_PASSWORD not set in environment variables',
      );
      return;
    }

    const existingAdmin = await usersService.findUserByEmail(adminEmail);

    if (!existingAdmin) {
      await usersService.createUser({
        email: adminEmail,
        password: adminPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: UserRole.ADMIN,
      });
      Logger.log(`Default admin user created: ${adminEmail}`);
    } else {
      Logger.log(`Admin user already exists: ${adminEmail}`);
    }
  } catch (error) {
    Logger.error('Failed to create admin user:', error.message);
    process.exit(1);
  } finally {
    if (app) {
      Logger.log('Closing application...');
      await app.close();
    }
  }
}

void createAdminUser();
