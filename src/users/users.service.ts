import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { plainToInstance } from 'class-transformer';

import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/input/create-user.dto';
import { UserResponseDto } from './dto/output/userResponse.dto';
import { UsersRepository } from './users.repository';
import { UpdateUserDto } from './dto/input/update-user.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger('UsersService');
  constructor(private readonly usersRepository: UsersRepository) {}

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    try {
      const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

      const userToCreate = {
        ...createUserDto,
        password: hashedPassword,
      };

      const user: User = await this.usersRepository.createUser(userToCreate);
      return plainToInstance(UserResponseDto, user.toObject());
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  async findAllUsers(): Promise<UserResponseDto[]> {
    const users: User[] = await this.usersRepository.findAllUsers();
    return users.map((user) =>
      plainToInstance(UserResponseDto, user.toObject()),
    );
  }

  async findOneUser(id: string): Promise<UserResponseDto> {
    const user: User = await this.usersRepository.findUserById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return plainToInstance(UserResponseDto, user.toObject());
  }

  async findUserByEmail(email: string): Promise<User> {
    return this.usersRepository.findUserByEmail(email);
  }

  async updateUser(
    id: string,
    updateData: UpdateUserDto,
  ): Promise<UserResponseDto> {
    try {
      const user: User = await this.usersRepository.updateUser(id, updateData);
      if (!user) throw new NotFoundException(`User with ID ${id} not found`);
      return plainToInstance(UserResponseDto, user.toObject());
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }

  async removeUser(id: string): Promise<UserResponseDto> {
    const user: User = await this.usersRepository.removeUser(id);
    if (!user) {
      throw new BadRequestException(`User with ID ${id} not found`);
    }
    return plainToInstance(UserResponseDto, user.toObject());
  }

  async delete(id: string): Promise<void> {
    await this.usersRepository.deleteUser(id);
  }

  private handleDBExceptions(error: any) {
    if (error.code === '11000')
      throw new BadRequestException(
        `Email already exists in db ${JSON.stringify(error.keyValue)}`,
      );

    this.logger.error(error);
    throw new InternalServerErrorException(
      'Unexpected error - check server logs',
    );
  }
}
