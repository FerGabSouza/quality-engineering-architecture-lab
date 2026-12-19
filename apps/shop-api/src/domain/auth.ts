import { createHmac, timingSafeEqual } from 'node:crypto';
import { problems } from './errors.js';

export interface User {
  username: string;
  locked: boolean;
}

const USERS: Record<string, User> = {
  standard_user: { username: 'standard_user', locked: false },
  bulk_buyer: { username: 'bulk_buyer', locked: false },
  locked_out_user: { username: 'locked_out_user', locked: true },
};

const TOKEN_TTL_SECONDS = 3600;

export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly password: string,
    private readonly now: () => number = () => Date.now(),
  ) {}

  issue(username: string, password: string): { accessToken: string; expiresIn: number } {
    const user = USERS[username];
    if (!user || !safeEqual(password, this.password)) {
      throw problems.unauthorized();
    }
    if (user.locked) {
      throw problems.lockedOut();
    }
    const payload = Buffer.from(
      JSON.stringify({ sub: username, exp: Math.floor(this.now() / 1000) + TOKEN_TTL_SECONDS }),
    ).toString('base64url');
    return { accessToken: `${payload}.${this.sign(payload)}`, expiresIn: TOKEN_TTL_SECONDS };
  }

  verify(header: string | undefined): User {
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const [payload, signature] = token?.split('.') ?? [];
    if (!payload || !signature || !safeEqual(signature, this.sign(payload))) {
      throw problems.unauthorized();
    }
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) as {
      sub: string;
      exp: number;
    };
    const user = USERS[claims.sub];
    if (!user || claims.exp * 1000 < this.now()) {
      throw problems.unauthorized();
    }
    return user;
  }

  private sign(payload: string): string {
    return createHmac('sha256', this.secret).update(payload).digest('base64url');
  }
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
