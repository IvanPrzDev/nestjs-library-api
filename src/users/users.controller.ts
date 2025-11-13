import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Patch,
  UseGuards,
  UseInterceptors,
  HttpCode,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guards';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { User, UserRole } from './entities/user.entity';
import { AccessInterceptor } from '../common/interceptors/access-control.interceptor';
import { plainToInstance } from 'class-transformer';

import { CreateUserDto } from './dto/input/create-user.dto';
import { UserResponseDto } from './dto/output/userResponse.dto';
import { UpdateUserDto } from './dto/input/update-user.dto';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import {
  ApiCreateUser,
  ApiGetAllUsers,
  ApiGetUser,
  ApiUpdateUser,
  ApiRemoveUser,
} from '../common/decorators/api-responses';
import { RegisterDto } from './dto/input';
import { GetUser } from 'src/auth/decorators/get-user.decorator';
import { Types } from 'mongoose';

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiCreateUser()
  async create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const user: User = await this.usersService.createUser(createUserDto);
    return plainToInstance(UserResponseDto, user.toObject());
  }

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

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiGetAllUsers()
  async findAll(): Promise<UserResponseDto[]> {
    const users: User[] = await this.usersService.findAllUsers();
    return users.map((user) => plainToInstance(UserResponseDto, user));
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.USER)
  @UseInterceptors(AccessInterceptor)
  @ApiGetUser()
  async findOne(@Param('id') id: string): Promise<UserResponseDto> {
    const user: User = await this.usersService.findOneUser(id);
    return plainToInstance(UserResponseDto, user.toObject());
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.USER)
  @UseInterceptors(AccessInterceptor)
  @ApiUpdateUser()
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user: User = await this.usersService.updateUser(id, updateUserDto);
    return plainToInstance(UserResponseDto, user.toObject());
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiRemoveUser()
  async remove(@Param('id') id: string): Promise<void> {
    await this.usersService.removeUser(id);
  }
}
