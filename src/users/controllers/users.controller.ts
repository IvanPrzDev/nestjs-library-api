import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { UsersService } from '../users.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guards';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { User, UserRole } from '../entities/user.entity';
import { plainToInstance } from 'class-transformer';
import { UserResponseDto } from '../dto/output/userResponse.dto';
import { ApiTags } from '@nestjs/swagger';
import { RegisterDto } from '../dto/input';
import { GetUser } from '../../auth/decorators/get-user.decorator';
import { Types } from 'mongoose';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto): Promise<UserResponseDto> {
    const user = await this.usersService.registerUser(registerDto);
    return plainToInstance(UserResponseDto, user.toObject());
  }

  @Get('confirm/:token')
  async confirmEmail(
    @Param('token') token: string,
  ): Promise<{ message: string }> {
    return this.usersService.confirmUserEmail(token);
  }

  @Post('request-deactivation')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.USER, UserRole.ADMIN)
  async requestDeactivation(
    @GetUser() user: User,
  ): Promise<{ message: string }> {
    return this.usersService.requestDeactivation(
      (user._id as Types.ObjectId).toHexString(),
    );
  }

  @Get('confirm-deactivation/:token')
  async confirmDeactivation(
    @Param('token') token: string,
  ): Promise<{ message: string }> {
    return await this.usersService.confirmDeactivation(token);
  }
}
