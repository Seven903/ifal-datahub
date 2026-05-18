import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common'
import { Observable, map } from 'rxjs'
import { randomUUID } from 'crypto'

export interface ApiEnvelope<T> {
  data: T
  meta: {
    requestId: string
    timestamp: string
  }
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiEnvelope<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiEnvelope<T>> {
    return next.handle().pipe(
      map((data) => ({
        data,
        meta: {
          requestId: randomUUID(),
          timestamp: new Date().toISOString(),
        },
      })),
    )
  }
}
