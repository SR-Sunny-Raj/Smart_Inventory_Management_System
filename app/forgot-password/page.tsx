import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { auth } from '@/auth';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

export const instant = false;

export default async function ForgotPasswordPage() {
  await connection();

  const session = await auth();

  if (session?.user) {
    redirect('/dashboard');
  }

  return (
    <AuthShell
      title="Reset your password"
      description="Request a secure, single-use password reset link for your account."
      footer={
        <p>
          Remember your password?{' '}
          <Link
            href="/login"
            className="font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Return to sign in
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
