import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { registrationRateLimiter } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72),
});

export async function POST(request: Request) {
  // Identify the client making the request.
  const clientIp = getClientIp(request);

  // Check the registration rate limit.
  let rateLimit;

  try {
    rateLimit = await registrationRateLimiter.limit(clientIp);
  } catch (error) {
    console.error('Registration rate limiter failed:', error);

    return NextResponse.json(
      {
        message:
          'Registration is temporarily unavailable. Please try again later.',
      },
      { status: 503 },
    );
  }

  // Reject requests that exceed the limit.
  if (!rateLimit.success) {
    const retryAfter = Math.max(
      1,
      Math.ceil((rateLimit.reset - Date.now()) / 1000),
    );

    return NextResponse.json(
      {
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

  try {
    // 1. Read and validate request body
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

    // 2. Check whether the email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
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

    // 3. Hash the password
    const passwordHash = await bcrypt.hash(password, 12);

    // 4. Create the user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'VIEWER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Account created successfully.',
        user,
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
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
