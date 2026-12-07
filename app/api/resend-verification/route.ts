import { NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizeAccountEmail } from '@/features/auth/lib/account-email';
import {
  createEmailVerificationToken,
  hashEmailVerificationToken,
} from '@/features/auth/server/email-verification-token';
import { sendVerificationEmail } from '@/features/auth/server/send-verification-email';
import { getClientIp } from '@/lib/client-ip';
import { prisma } from '@/lib/prisma';
import { verificationEmailRateLimiter } from '@/lib/rate-limit';

const RESEND_COOLDOWN_MS = 60 * 1000;

const resendVerificationSchema = z.object({
  email: z.string().trim().email().transform(normalizeAccountEmail),
});

const acceptedResponse = {
  success: true,
  message:
    'If an eligible unverified account exists, a verification email will be sent.',
};

export async function POST(request: Request) {
  const clientIp = getClientIp(request);

  let rateLimit;

  try {
    rateLimit = await verificationEmailRateLimiter.limit(clientIp);
  } catch (error) {
    console.error('Verification-email rate limiter failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          'Verification email requests are temporarily unavailable. Please try again later.',
      },
      { status: 503 },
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
        message:
          'Too many verification email requests. Please try again later.',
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
      { status: 400 },
    );
  }

  const parsedBody = resendVerificationSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Enter a valid email address.',
      },
      { status: 400 },
    );
  }

  const { email } = parsedBody.data;

  try {
    const user = await prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        isDemoAccount: true,
        emailVerifiedAt: true,
        emailVerificationToken: {
          select: {
            createdAt: true,
          },
        },
      },
    });

    if (!user || !user.isActive || user.isDemoAccount || user.emailVerifiedAt) {
      return NextResponse.json(acceptedResponse);
    }

    const lastTokenCreatedAt = user.emailVerificationToken?.createdAt.getTime();

    if (
      lastTokenCreatedAt !== undefined &&
      Date.now() - lastTokenCreatedAt < RESEND_COOLDOWN_MS
    ) {
      return NextResponse.json(acceptedResponse);
    }

    const verificationToken = await createEmailVerificationToken(user.id);
    const verificationTokenHash = hashEmailVerificationToken(
      verificationToken.token,
    );

    try {
      await sendVerificationEmail({
        recipientName: user.name,
        recipientEmail: user.email,
        token: verificationToken.token,
      });
    } catch (error) {
      await prisma.emailVerificationToken.deleteMany({
        where: {
          userId: user.id,
          tokenHash: verificationTokenHash,
        },
      });

      console.error('Failed to resend the verification email:', error);

      return NextResponse.json(
        {
          success: false,
          message:
            'We could not send the verification email. Please try again later.',
        },
        { status: 503 },
      );
    }

    return NextResponse.json(acceptedResponse);
  } catch (error) {
    console.error('Verification-email resend request failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not process the verification email request.',
      },
      { status: 500 },
    );
  }
}
