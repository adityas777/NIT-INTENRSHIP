import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard that validates the JWT access token on protected routes.
 * Attaches the decoded payload (sub, email, role, organizationId) to req.user.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
