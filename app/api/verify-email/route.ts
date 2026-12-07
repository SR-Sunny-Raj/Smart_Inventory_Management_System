import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { verifyEmailAddress } from '@/features/auth/server/verify-email-address';

const verificationTokenSchema = z
  .string()
  .length(43)
  .regex(/^[A-Za-z0-9_-]+$/);

function createResultUrl(
  request: NextRequest,
  status: 'verified' | 'already-verified' | 'expired' | 'invalid',
): URL {
  const resultUrl = new URL('/verify-email', request.url);

  resultUrl.searchParams.set('status', status);

  return resultUrl;
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const parsedToken = verificationTokenSchema.safeParse(formData.get('token'));

  if (!parsedToken.success) {
    return NextResponse.redirect(createResultUrl(request, 'invalid'), 303);
  }

  const result = await verifyEmailAddress(parsedToken.data);

  return NextResponse.redirect(createResultUrl(request, result), 303);
}
