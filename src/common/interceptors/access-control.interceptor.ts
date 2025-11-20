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
    const bodyData = request.body;

    if (currentUser.role === 'user') {
      if (bodyData) {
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
