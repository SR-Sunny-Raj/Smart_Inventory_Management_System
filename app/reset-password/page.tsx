import Link from 'next/link';
import { CircleAlert } from 'lucide-react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { auth } from '@/auth';
import { AuthShell } from '@/components/auth/auth-shell';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const instant = false;

type ResetPasswordPageProps = {
  searchParams: Promise<{
    token?: string | string[];
  }>;
};

function isValidTokenFormat(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  await connection();

  const [session, query] = await Promise.all([auth(), searchParams]);

  if (session?.user) {
    redirect('/dashboard');
  }

  const token = typeof query.token === 'string' ? query.token : null;

  const hasValidTokenFormat = token !== null && isValidTokenFormat(token);

  return (
    <AuthShell
      title={
        hasValidTokenFormat ? 'Choose a new password' : 'Invalid reset link'
      }
      description={
        hasValidTokenFormat
          ? 'Enter a new password to restore access to your account.'
          : 'This password reset link is incomplete or invalid.'
      }
      footer={
        <p>
          Return to{' '}
          <Link
            href="/login"
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            sign in
          </Link>
        </p>
      }
    >
      {hasValidTokenFormat ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="space-y-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-100 text-red-700">
            <CircleAlert className="size-7" aria-hidden="true" />
          </div>

          <p className="text-sm leading-6 text-slate-600">
            The reset token is missing or malformed. Request a new password
            reset email to continue.
          </p>

          <Link
            href="/forgot-password"
            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#26332D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34443d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            Request a new reset link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
