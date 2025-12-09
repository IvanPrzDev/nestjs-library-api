import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

import { User, UserRole } from './entities/user.entity';
import { CreateUserDto, UpdateUserDto, RegisterDto } from './dto/input';
import { UsersRepository } from './users.repository';
import { MailService } from 'src/mail/mail.service';
import { QueueService } from 'src/queue/queue.service';
import { Types } from 'mongoose';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly mailService: MailService,
    private readonly queueService: QueueService,
  ) {}

  async createUser(createUserDto: CreateUserDto): Promise<User> {
    const hashedPassword: string = await bcrypt.hash(
      createUserDto.password,
      10,
    );

    const userToCreate: CreateUserDto & { password: string } = {
      ...createUserDto,
      password: hashedPassword,
    };

    const user: User = await this.usersRepository.createUser(userToCreate);

    await this.queueService.addWelcomeEmail({
      email: user.email,
      firstName: user.firstName,
      password: createUserDto.password,
    });
    return user;
  }

  async registerUser(registerDto: RegisterDto): Promise<User> {
    const hashedPassword: string = await bcrypt.hash(registerDto.password, 10);
    const confirmationToken = crypto.randomBytes(32).toString('hex');

    const userToCreate = {
      ...registerDto,
      password: hashedPassword,
      isActive: false,
      emailConfirmationToken: confirmationToken,
      role: UserRole.USER,
    };

    const user: User = await this.usersRepository.createUser(userToCreate);
    const confirmationUrl = `${process.env.EMAIL_CONFIRMATION_URL}/${confirmationToken}`;

    await this.queueService.addEmailConfirmation({
      email: user.email,
      firstName: user.firstName,
      confirmationUrl: confirmationUrl,
    });
    return user;
  }

  async findUserByConfirmationToken(token: string): Promise<User> {
    return this.usersRepository.findUserByConfirmationToken(token);
  }

  async confirmUserEmail(token: string): Promise<{ message: string }> {
    const user: User =
      await this.usersRepository.findUserByConfirmationToken(token);
    if (!user) {
      throw new NotFoundException(`User not found`);
    }
    if (user.isActive) {
      throw new BadRequestException('Email is already confirmed');
    }

    await this.updateUser((user._id as Types.ObjectId).toHexString(), {
      isActive: true,
      emailConfirmationToken: null,
    });

    return { message: 'Email confirmed successfully' };
  }

  async findAllUsers(): Promise<User[]> {
    return this.usersRepository.findAllUsers();
  }

  async findOneUser(id: string): Promise<User> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID format.');
    }
    const user: User = await this.usersRepository.findUserById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async findUserByEmail(email: string): Promise<User> {
    return this.usersRepository.findUserByEmail(email);
  }

  async updateUser(id: string, updateData: UpdateUserDto): Promise<User> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID format.');
    }

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    const user: User = await this.usersRepository.updateUser(id, updateData);
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);
    return user;
  }

  async removeUser(id: string): Promise<User> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID format.');
    }

    const user: User = await this.usersRepository.removeUser(id);
    if (!user) {
      throw new BadRequestException(`User with ID ${id} not found`);
    }
    return user;
  }

  async delete(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID format.');
    }

    await this.usersRepository.deleteUser(id);
  }

  async requestDeactivation(userId: string): Promise<{ message: string }> {
    const user: User = await this.findOneUser(userId);
    if (!user.isActive)
      throw new BadRequestException('Account is already deactivated');

    const deactivationToken = crypto.randomBytes(32).toString('hex');
    await this.updateUser(userId, {
      emailConfirmationToken: deactivationToken,
    });

    const deactivationUrl = `${process.env.EMAIL_CONFIRMATION_URL}-deactivation/${deactivationToken}`;
    await this.queueService.addAccountDeactivation({
      email: user.email,
      firstName: user.firstName,
      confirmationUrl: deactivationUrl,
    });
    return { message: 'Deactivation email sent successfully' };
  }

  async confirmDeactivation(token: string): Promise<{ message: string }> {
    const user: User =
      await this.usersRepository.findUserByConfirmationToken(token);
    if (!user) {
      throw new NotFoundException(`Invalid deactivation token`);
    }
    if (!user.isActive) {
      throw new BadRequestException('Account is already deactivated');
    }

    await this.updateUser((user._id as Types.ObjectId).toHexString(), {
      isActive: false,
      emailConfirmationToken: null,
    });

    return { message: 'Account deactivated successfully' };
  }
}
