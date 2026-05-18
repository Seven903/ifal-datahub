import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { UserRole } from '../enums'
import { ROLES_KEY } from '../decorators/roles.decorator'
import type { JwtPayload } from './jwt-auth.guard'
import { FastifyRequest } from 'fastify'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    if (!requiredRoles || requiredRoles.length === 0) return true

    const request = context.switchToHttp().getRequest<FastifyRequest & { user: JwtPayload }>()
    const { user } = request

    const ROLE_HIERARCHY: Record<UserRole, number> = {
      admin: 3,
      analyst: 2,
      viewer: 1,
    }

    const userLevel = ROLE_HIERARCHY[user.role] ?? 0
    const minRequired = Math.min(...requiredRoles.map((r) => ROLE_HIERARCHY[r] ?? 99))

    if (userLevel < minRequired) {
      throw new ForbiddenException(
        `Acesso negado. Papel necessário: ${requiredRoles.join(' ou ')}`,
      )
    }

    return true
  }
}
