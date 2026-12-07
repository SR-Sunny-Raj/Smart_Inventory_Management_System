import { NextResponse } from 'next/server';
import { accountProfileInputSchema } from '@/features/settings/lib/account-settings-input';
import { updateAccountProfile } from '@/features/settings/server/update-account-profile';
import { authorizeAuthenticatedApiRequest } from '@/lib/auth-guard';

export async function PATCH(request: Request) {
  const authorization = await authorizeAuthenticatedApiRequest();

  if (authorization.status !== 200) {
    return NextResponse.json(
      {
        success: false,
        message: 'You must be signed in to update your profile.',
      },
      {
        status: 401,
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

  const parsedBody = accountProfileInputSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsedBody.error.issues[0]?.message ?? 'Enter valid profile details.',
      },
      {
        status: 400,
      },
    );
  }

  try {
    const result = await updateAccountProfile(
      authorization.session.user.id,
      parsedBody.data,
    );

    if (!result.success) {
      const status = result.code === 'user-not-found' ? 404 : 403;

      return NextResponse.json(result, {
        status,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Your profile was updated.',
      user: result.user,
    });
  } catch (error) {
    console.error('Account profile update failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not update your profile. Please try again.',
      },
      {
        status: 500,
      },
    );
  }
}
