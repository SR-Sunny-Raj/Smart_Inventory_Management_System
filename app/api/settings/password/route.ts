import { NextResponse } from 'next/server';
import { accountPasswordInputSchema } from '@/features/settings/lib/account-settings-input';
import { changeAccountPassword } from '@/features/settings/server/change-account-password';
import { authorizeAuthenticatedApiRequest } from '@/lib/auth-guard';
import { getClientIp } from '@/lib/client-ip';
import { accountSecurityRateLimiter } from '@/lib/rate-limit';

function getFailureStatus(
  code:
    | 'user-not-found'
    | 'account-inactive'
    | 'demo-read-only'
    | 'password-unavailable'
    | 'current-password-invalid'
    | 'concurrent-update',
): number {
  if (code === 'user-not-found') {
    return 404;
  }

  if (code === 'account-inactive' || code === 'demo-read-only') {
    return 403;
  }

  if (code === 'concurrent-update') {
    return 409;
  }

  return 400;
}

export async function PATCH(request: Request) {
  const authorization = await authorizeAuthenticatedApiRequest();

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message: 'You must be signed in to change your password.',
      },
      {
        status: 401,
      },
    );
  }

  const clientIp = getClientIp(request);

  let rateLimit;

  try {
    rateLimit = await accountSecurityRateLimiter.limit(
      `${authorization.session.user.id}:${clientIp}`,
    );
  } catch (error) {
    console.error('Account security rate limiter failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          'Password changes are temporarily unavailable. Please try again later.',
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
        message: 'Too many password-change attempts. Please try again later.',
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

  const parsedBody = accountPasswordInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ??
          'Enter valid password details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await changeAccountPassword(
      authorization.session.user.id,
      parsedBody.data,
    );

    if (!result.success) {
      return NextResponse.json(result, {
        status: getFailureStatus(result.code),
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Your password was changed successfully.',
    });
  } catch (error) {
    console.error('Account password change failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not change your password. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
