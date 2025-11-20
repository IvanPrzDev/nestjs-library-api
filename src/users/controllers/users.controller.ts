import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Patch,
  UseInterceptors,
} from '@nestjs/common';
import { UsersService } from '../users.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guards';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { User, UserRole } from '../entities/user.entity';
import { plainToInstance } from 'class-transformer';
import { UserResponseDto } from '../dto/output/userResponse.dto';
import { ApiTags } from '@nestjs/swagger';
import { RegisterDto, UpdateUserDto } from '../dto/input';
import { GetUser } from '../../auth/decorators/get-user.decorator';
import { Types } from 'mongoose';
import { ApiGetUser, ApiUpdateUser } from 'src/common/decorators/api-responses';
import { AccessInterceptor } from 'src/common/interceptors/access-control.interceptor';
import { ParamIdUser } from '../../common/decorators/param-id-user.decorator';

@ApiTags('users')
@Roles(UserRole.USER)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto): Promise<UserResponseDto> {
    const user = await this.usersService.registerUser(registerDto);
    return plainToInstance(UserResponseDto, user.toObject());
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseInterceptors(AccessInterceptor)
  @ApiGetUser()
  async findOne(@ParamIdUser() id: string): Promise<UserResponseDto> {
    const user: User = await this.usersService.findOneUser(id);
    return plainToInstance(UserResponseDto, user.toObject());
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseInterceptors(AccessInterceptor)
  @ApiUpdateUser()
  async update(
    @ParamIdUser() id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user: User = await this.usersService.updateUser(id, updateUserDto);
    return plainToInstance(UserResponseDto, user.toObject());
  }

  @Get('confirm/:token')
  async confirmEmail(
    @Param('token') token: string,
  ): Promise<{ message: string }> {
    return this.usersService.confirmUserEmail(token);
  }

  @Get('confirm-deactivation/:token')
  async confirmDeactivation(
    @Param('token') token: string,
  ): Promise<{ message: string }> {
    return await this.usersService.confirmDeactivation(token);
  }

  @Post('request-deactivation')
  @UseGuards(JwtAuthGuard, RolesGuard)
  async requestDeactivation(
    @GetUser() user: User,
  ): Promise<{ message: string }> {
    return this.usersService.requestDeactivation(
      (user._id as Types.ObjectId).toHexString(),
    );
  }
}
