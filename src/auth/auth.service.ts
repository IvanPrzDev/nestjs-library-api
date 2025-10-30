import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from 'src/users/users.service';
import { AuthResponseDto } from './dto/output/auth-response.dto';
import { LoginDto } from './dto/input/login.dto';
import * as bcrypt from 'bcryptjs';
import { plainToInstance } from 'class-transformer';
import { UserResponseDto } from 'src/users/dto/output/userResponse.dto';
import { Types } from 'mongoose';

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
