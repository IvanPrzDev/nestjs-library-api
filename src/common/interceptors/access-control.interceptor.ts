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
    const bodyData = request.body;

    if (currentUser.role === 'user') {
      if (userIdParam && currentUser._id.toString() !== userIdParam) {
        throw new ForbiddenException('Access denied');
      }

      if (bodyData && typeof bodyData === 'object') {
        const forbiddenFields = ['role', 'isActive', '_id'];
        const hasRestrictedFields = forbiddenFields.some((field) =>
          Object.prototype.hasOwnProperty.call(bodyData, field),
        );

        if (hasRestrictedFields) {
          throw new ForbiddenException();
        }
      }
    }

    return next.handle();
  }
}
