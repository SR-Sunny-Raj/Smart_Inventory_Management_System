import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { UserRole } from '@/app/generated/prisma/enums';
import {
  isDemoAccountEmail,
  normalizeAccountEmail,
} from '@/features/auth/lib/account-email';
import { generateEmailVerificationToken } from '@/features/auth/server/email-verification-token';
import { sendVerificationEmail } from '@/features/auth/server/send-verification-email';
import { getClientIp } from '@/lib/client-ip';
import { prisma } from '@/lib/prisma';
import { registrationRateLimiter } from '@/lib/rate-limit';

const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().transform(normalizeAccountEmail),
    password: z.string().min(8).max(72),
    confirmPassword: z.string().min(1),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);

  let rateLimit;

  try {
    rateLimit = await registrationRateLimiter.limit(clientIp);
  } catch (error) {
    console.error('Registration rate limiter failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          'Registration is temporarily unavailable. Please try again later.',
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
        message: 'Too many registration attempts. Please try again later.',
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

  const parsedData = registerSchema.safeParse(body);

  if (!parsedData.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Invalid registration data.',
        errors: parsedData.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { name, email, password } = parsedData.data;
  const demoAccount = isDemoAccountEmail(email);

  try {
    const existingUser = await prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: 'An account with this email already exists.',
        },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verificationToken = demoAccount
      ? null
      : generateEmailVerificationToken();

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: UserRole.VIEWER,
        isDemoAccount: demoAccount,
        emailVerificationToken: verificationToken
          ? {
              create: {
                tokenHash: verificationToken.tokenHash,
                expiresAt: verificationToken.expiresAt,
                createdAt: verificationToken.createdAt,
              },
            }
          : undefined,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isDemoAccount: true,
        createdAt: true,
      },
    });

    if (demoAccount) {
      return NextResponse.json(
        {
          success: true,
          requiresEmailVerification: false,
          message: 'Demo account created. You can sign in now.',
          user,
        },
        { status: 201 },
      );
    }

    if (!verificationToken) {
      throw new Error(
        'A verification token was not generated for a regular account.',
      );
    }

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
          tokenHash: verificationToken.tokenHash,
        },
      });
      console.error(
        'Account created, but verification email delivery failed:',
        error,
      );

      return NextResponse.json(
        {
          success: false,
          accountCreated: true,
          requiresEmailVerification: true,
          message:
            'Your account was created, but we could not send the verification email. Please request a new verification email.',
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        requiresEmailVerification: true,
        message: 'Account created. Check your email to verify your address.',
        user,
      },
      { status: 201 },
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        {
          success: false,
          message: 'An account with this email already exists.',
        },
        { status: 409 },
      );
    }

    console.error('Registration error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Something went wrong during registration.',
      },
      { status: 500 },
    );
  }
}
