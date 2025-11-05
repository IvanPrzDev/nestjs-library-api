import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/input/create-user.dto';
import { UsersRepository } from './users.repository';
import { UpdateUserDto } from './dto/input/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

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
