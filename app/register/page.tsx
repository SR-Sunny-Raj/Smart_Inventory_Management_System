import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { auth } from '@/auth';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export const instant = false;

export default async function RegisterPage() {
  await connection();

  const session = await auth();

  if (session?.user) {
    redirect('/dashboard');
  }

  return (
    <AuthShell
      title="Create your account"
      description="Register with a real email address or choose privacy-friendly demo access."
      narrowScreenTypography="prominent"
      footer={
        <p>
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <p className="text-sm font-semibold text-emerald-900">
          Exploring the portfolio?
        </p>

        <p className="mt-1 text-sm leading-6 text-emerald-800">
          Use any unique <span className="font-semibold">@demo.test</span>{' '}
          address to skip email verification. No personal email is required.
        </p>
      </div>

      <RegisterForm />
    </AuthShell>
  );
}
