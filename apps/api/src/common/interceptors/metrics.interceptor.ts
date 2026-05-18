import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common'
import { Observable, tap } from 'rxjs'
import { FastifyRequest, FastifyReply } from 'fastify'
import { MetricsService } from '../../modules/metrics/metrics.service'

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<FastifyRequest>()
    const { method, routerPath } = req
    const route = routerPath ?? req.url ?? 'unknown'
    const end = this.metrics.httpDurationSeconds.startTimer({ method, route })

    return next.handle().pipe(
      tap({
        next: () => {
          const res = context.switchToHttp().getResponse<FastifyReply>()
          const statusCode = String(res.statusCode)
          this.metrics.httpRequestsTotal.inc({ method, route, status_code: statusCode })
          end()
        },
        error: () => {
          this.metrics.httpRequestsTotal.inc({ method, route, status_code: '500' })
          end()
        },
      }),
    )
  }
}
