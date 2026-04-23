import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';

export interface JwtPayload {
  sub: string;          // user id
  email: string;
  role: string;
  organizationId: string;
}

/**
 * JWT strategy — validates access tokens and attaches user payload to req.user.
 * This enables tenant isolation: every request carries organizationId.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'fallback-secret',
    });
  }

  async validate(payload: JwtPayload) {
    // Verify user still exists (handles deleted/deactivated accounts)
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, organizationId: true },
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    return user; // attached to req.user
  }
}
