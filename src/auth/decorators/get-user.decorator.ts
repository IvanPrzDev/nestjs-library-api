import {
  createParamDecorator,
  ExecutionContext,
  NotFoundException,
} from '@nestjs/common';
import { UserResponseDto } from '../../users/dto/output/userResponse.dto';

export const GetUser = createParamDecorator(
  (data: string, ctx: ExecutionContext): UserResponseDto => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    if (!user) throw new NotFoundException('User not found');
    return !data ? user : user[data];
  },
);
