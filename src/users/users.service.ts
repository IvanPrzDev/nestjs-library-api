import { Injectable, NotFoundException } from '@nestjs/common';
import { plainToClass } from 'class-transformer';

import { CreateUserDto } from './dto/input/create-user.dto';
import { UserResponseDto } from './dto/output/userResponse.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async createUser(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const user = await this.usersRepository.createUser(createUserDto);
    return plainToClass(UserResponseDto, user.toObject());
  }

  async findAllUsers(): Promise<UserResponseDto[]> {
    const users = await this.usersRepository.findAllUsers();
    return users.map((user) => plainToClass(UserResponseDto, user.toObject()));
  }

  async findOneUser(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findUserById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return plainToClass(UserResponseDto, user.toObject());
  }

  async updateUser(
    id: string,
    updateData: Partial<CreateUserDto>,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.updateUser(id, updateData);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return plainToClass(UserResponseDto, user.toObject());
  }

  async removeUser(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.removeUser(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return plainToClass(UserResponseDto, user.toObject());
  }

  // async delete(id: string): Promise<User> {
  //   const user = await this.usersRepository.deleteUser(id);
  //   if (!user) {
  //     throw new NotFoundException(`User with ID ${id} not found`);
  //   }
  //   return user;
  // }
}
