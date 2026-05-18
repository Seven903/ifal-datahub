import { Injectable, UnauthorizedException } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { UserRole } from '../enums'

export interface JwtPayload {
  sub: string
  email: string
  role: UserRole
  iat?: number
  exp?: number
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  override handleRequest<T extends JwtPayload>(err: Error | null, user: T | false): T {
    if (err || !user) {
      throw err ?? new UnauthorizedException('Token inválido ou expirado')
    }
    return user
  }
}
