import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { UserResponseDto } from '../../users/dto/output/userResponse.dto';

@Injectable()
export class AccessInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const currentUser: UserResponseDto = request.user;
    const userIdParam = request.params.id;

    if (
      currentUser.role === 'user' &&
      userIdParam &&
      currentUser._id.toString() !== userIdParam
    ) {
      throw new ForbiddenException('Access denied');
    }

    return next.handle();
  }
}
