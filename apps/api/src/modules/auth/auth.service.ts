import { Injectable, UnauthorizedException, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { Strategy as LocalStrategy } from 'passport-local'
import * as argon2 from 'argon2'
import { randomBytes, createHash } from 'crypto'
import { PrismaService } from '../../prisma/prisma.service'
import type { JwtPayload } from '../../common/guards/jwt-auth.guard'

// ─── Auth Service ──────────────────────────────────────────

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<JwtPayload> {
    const user = await this.prisma.user.findUnique({ where: { email, isActive: true } })

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas')
    }

    const valid = await argon2.verify(user.passwordHash, password)
    if (!valid) {
      throw new UnauthorizedException('Credenciais inválidas')
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    this.logger.log(`User ${user.email} authenticated`)

    return { sub: user.id, email: user.email, role: user.role }
  }

  async login(payload: JwtPayload): Promise<{
    accessToken: string
    refreshToken: string
    expiresIn: number
  }> {
    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
    })

    const rawRefresh = randomBytes(64).toString('hex')
    const tokenHash = createHash('sha256').update(rawRefresh).digest('hex')

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    await this.prisma.refreshToken.create({
      data: { userId: payload.sub, tokenHash, expiresAt },
    })

    return { accessToken, refreshToken: rawRefresh, expiresIn: 900 }
  }

  async refreshAccessToken(rawToken: string): Promise<{ accessToken: string; expiresIn: number }> {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex')

    const record = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    })

    if (!record || !record.user.isActive) {
      throw new UnauthorizedException('Refresh token inválido ou expirado')
    }

    const payload: JwtPayload = {
      sub: record.user.id,
      email: record.user.email,
      role: record.user.role,
    }

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
    })

    return { accessToken, expiresIn: 900 }
  }

  async logout(rawToken: string): Promise<void> {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex')
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    })
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }
}

// ─── JWT Strategy ──────────────────────────────────────────

@Injectable()
export class JwtPassportStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      ignoreExpiration: false,
    })
  }

  validate(payload: JwtPayload): JwtPayload {
    return payload
  }
}

// ─── Local Strategy ────────────────────────────────────────

@Injectable()
export class LocalPassportStrategy extends PassportStrategy(LocalStrategy, 'local') {
  constructor(private readonly authService: AuthService) {
    super({ usernameField: 'email' })
  }

  async validate(email: string, password: string): Promise<JwtPayload> {
    return this.authService.validateUser(email, password)
  }
}
