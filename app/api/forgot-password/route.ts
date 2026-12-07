import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { passwordResetRequestInputSchema } from '@/features/auth/lib/password-recovery-input';
import { requestPasswordReset } from '@/features/auth/server/request-password-reset';
import { getClientIp } from '@/lib/client-ip';
import { passwordResetRateLimiter } from '@/lib/rate-limit';

function hashRateLimitValue(value: string): string {
  return createHash('sha256').update(value).digest('hex');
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

  const parsedBody = passwordResetRequestInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ?? 'Enter a valid email address.',
      },
      {
        status: 400,
      },
    );
  }

  const clientIp = getClientIp(request);

  const emailKey = hashRateLimitValue(parsedBody.data.email);

  let rateLimit;

  try {
    rateLimit = await passwordResetRateLimiter.limit(`${clientIp}:${emailKey}`);
  } catch (error) {
    console.error('Password reset request rate limiter failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          'Password recovery is temporarily unavailable. Please try again later.',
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
        message: 'Too many password reset requests. Please try again later.',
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
    await requestPasswordReset(parsedBody.data);

    return NextResponse.json({
      success: true,
      message:
        'If an eligible account exists for that email, a password reset link has been sent.',
    });
  } catch (error) {
    console.error('Password reset request failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          'We could not process the password reset request. Please try again later.',
      },
      {
        status: 503,
      },
    );
  }
}
