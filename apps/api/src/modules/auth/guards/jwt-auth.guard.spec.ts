import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const SECRET = 'checkout-auth-test-secret';

function makeContext(request: Request): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const jwt = new JwtService({ secret: SECRET });
  const guard = new JwtAuthGuard(jwt);

  it('adds the signed user to the request from a bearer token', async () => {
    const token = await jwt.signAsync({ sub: 'user-1', role: 'CUSTOMER' });
    const request = {
      headers: { authorization: `Bearer ${token}` },
      cookies: {},
    } as unknown as Request;

    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'user-1', role: 'CUSTOMER' });
  });

  it('accepts the HttpOnly access-token cookie', async () => {
    const token = await jwt.signAsync({ sub: 'user-2', role: 'CUSTOMER' });
    const request = {
      headers: {},
      cookies: { access_token: token },
    } as unknown as Request;

    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true);
    expect(request.user).toEqual({ id: 'user-2', role: 'CUSTOMER' });
  });

  it('rejects missing and invalid tokens', async () => {
    const missing = { headers: {}, cookies: {} } as unknown as Request;
    const invalid = {
      headers: { authorization: 'Bearer invalid' },
      cookies: {},
    } as unknown as Request;

    await expect(guard.canActivate(makeContext(missing))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(guard.canActivate(makeContext(invalid))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
