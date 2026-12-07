import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { passwordResetInputSchema } from '@/features/auth/lib/password-recovery-input';
import {
  resetAccountPassword,
  type ResetAccountPasswordResult,
} from '@/features/auth/server/reset-account-password';
import { getClientIp } from '@/lib/client-ip';
import { accountSecurityRateLimiter } from '@/lib/rate-limit';

function hashRateLimitValue(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

type ResetFailureCode = Extract<
  ResetAccountPasswordResult,
  {
    success: false;
  }
>['code'];

function getFailureStatus(code: ResetFailureCode): number {
  if (code === 'concurrent-update') {
    return 409;
  }

  return 400;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: 'Request body must be valid JSON.',
      },
      {
        status: 400,
      },
    );
  }

  const parsedBody = passwordResetInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid password reset details.',
      },
      {
        status: 400,
      },
    );
  }

  const clientIp = getClientIp(request);

  const tokenKey = hashRateLimitValue(parsedBody.data.token);

  let rateLimit;

  try {
    rateLimit = await accountSecurityRateLimiter.limit(
      `${clientIp}:reset:${tokenKey}`,
    );
  } catch (error) {
    console.error('Password reset rate limiter failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          'Password reset is temporarily unavailable. Please try again later.',
      },
      {
        status: 503,
      },
    );
  }

  if (!rateLimit.success) {
    const retryAfter = Math.max(
      1,
      Math.ceil((rateLimit.reset - Date.now()) / 1000),
    );

    return NextResponse.json(
      {
        success: false,
        message: 'Too many password reset attempts. Please try again later.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfter),
          'X-RateLimit-Limit': String(rateLimit.limit),
          'X-RateLimit-Remaining': String(rateLimit.remaining),
        },
      },
    );
  }

  try {
    const result = await resetAccountPassword(parsedBody.data);

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Your password was reset successfully. You can now sign in.',
    });
  } catch (error) {
    console.error('Password reset failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not reset your password. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
