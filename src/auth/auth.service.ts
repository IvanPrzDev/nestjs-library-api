import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Types } from 'mongoose';

import { plainToInstance } from 'class-transformer';
import { AuthResponseDto } from './dto/output/auth-response.dto';
import { LoginDto } from './dto/input/login.dto';

import { UsersService } from '../users/users.service';
import { UserResponseDto } from '../users/dto/output/userResponse.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    const user = await this.usersService.findUserByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: (user._id as Types.ObjectId).toHexString(),
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    const userResponse = plainToInstance(UserResponseDto, user.toObject());

    return new AuthResponseDto(accessToken, userResponse);
  }
}
