import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Types } from 'mongoose';

import { AuthResponseDto } from './dto/output';
import { LoginDto } from './dto/input';
import { generateRandomPassword } from '../common/utils/password.utils';

import { UsersService } from '../users/users.service';
import { QueueService } from 'src/queue/queue.service';
import { User } from 'src/users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly queueService: QueueService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    const user: User = await this.usersService.findUserByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Account is deactivated');
    }

    const validPass: boolean = await bcrypt.compare(password, user.password);
    if (!validPass) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: (user._id as Types.ObjectId).toHexString(),
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    return { accessToken };
  }

  async forgotPassword(forgotPasswordDto: {
    email: string;
  }): Promise<{ message: string }> {
    const user = await this.usersService.findUserByEmail(
      forgotPasswordDto.email,
    );
    if (!user) {
      return {
        message: 'If that email is registered, a password reset has been sent',
      };
    }
    const newPassword = generateRandomPassword();

    await this.usersService.updateUser(
      (user._id as Types.ObjectId).toHexString(),
      { password: newPassword },
    );

    await this.queueService.addPasswordResetEmail({
      email: user.email,
      firstName: user.firstName,
      resetUrl: newPassword,
    });

    return {
      message: 'If that email is registered, a password reset has been sent',
    };
  }
}
