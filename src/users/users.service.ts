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

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly mailService: MailService,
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

    await this.mailService.sendEmail({
      to: user.email,
      firstName: user.firstName,
      password: createUserDto.password,
      subject: 'Welcome to Library System',
      text: `Hello ${user.firstName}, welcome to our Library System! Your account has been created successfully. Your password is: ${createUserDto.password}`,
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
    return user;
  }

  async findAllUsers(): Promise<User[]> {
    return this.usersRepository.findAllUsers();
  }

  async findOneUser(id: string): Promise<User> {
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
    const user: User = await this.usersRepository.updateUser(id, updateData);
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);
    return user;
  }

  async removeUser(id: string): Promise<User> {
    const user: User = await this.usersRepository.removeUser(id);
    if (!user) {
      throw new BadRequestException(`User with ID ${id} not found`);
    }
    return user;
  }

  async delete(id: string): Promise<void> {
    await this.usersRepository.deleteUser(id);
  }
}
