import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { auth } from '@/auth';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

type LoginPageProps = {
  searchParams: Promise<{
    passwordChanged?: string | string[];
    passwordReset?: string | string[];
  }>;
};

export const instant = false;

export default async function LoginPage({ searchParams }: LoginPageProps) {
  await connection();

  const [session, query] = await Promise.all([auth(), searchParams]);

  if (session?.user) {
    redirect('/dashboard');
  }

  const passwordChanged = query.passwordChanged === 'true';

  const passwordReset = query.passwordReset === 'true';

  const accountSecurityMessage = passwordChanged
    ? 'Your password was changed successfully. Sign in again with your new password.'
    : passwordReset
      ? 'Your password was reset successfully. You can now sign in.'
      : null;

  return (
    <AuthShell
      title="Sign in to your account"
      description="Access inventory insights, warehouse operations, and purchasing workflows."
      narrowScreenTypography="prominent"
      footer={
        <p>
          Don&apos;t have an account?{' '}
          <Link
            href="/register"
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Create an account
          </Link>
        </p>
      }
    >
      {accountSecurityMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm leading-6 text-emerald-800"
        >
          {accountSecurityMessage}
        </div>
      )}

      <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
        <p className="text-sm leading-6 text-emerald-800">
          <span className="font-semibold text-emerald-900">
            Exploring the portfolio?
          </span>{' '}
          Register with a unique{' '}
          <span className="font-semibold">@demo.test</span> address—no personal
          email or verification required.
        </p>
      </div>

      <LoginForm />
    </AuthShell>
  );
}
