import { NextResponse } from 'next/server';
import { authorizeApiRequest } from '@/lib/auth-guard';

export async function GET() {
  const authorization = await authorizeApiRequest('products:create');

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message:
          authorization.status === 401
            ? 'Authentication required.'
            : "You don't have permission to perform this action.",
      },
      { status: authorization.status },
    );
  }

  return NextResponse.json({
    success: true,
    message: 'API authorization successful!',
    user: authorization.session.user,
  });
}
