import { Body, Controller, Post } from '@nestjs/common';

import { AuthService } from './auth.service';
import { AuthResponseDto } from './dto/output/auth-response.dto';
import { LoginDto } from './dto/input/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(loginDto);
  }
}
