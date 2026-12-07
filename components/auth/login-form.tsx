'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Eye, EyeOff, LoaderCircle, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

function getResponseMessage(body: unknown): string | null {
  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  ) {
    return body.message;
  }

  return null;
}

export function LoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [canResendVerification, setCanResendVerification] = useState(false);
  const [isResendingVerification, setIsResendingVerification] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendSucceeded, setResendSucceeded] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setIsLoading(true);
    setCanResendVerification(false);
    setResendMessage('');
    setResendSucceeded(false);

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        redirectTo: '/dashboard',
      });

      if (!result?.ok || result.error) {
        if (result?.code === 'too_many_attempts') {
          setError(
            'Too many login attempts. Please try again after 15 minutes.',
          );
        } else if (result?.code === 'email_not_verified') {
          setError('Please verify your email address before signing in.');
          setCanResendVerification(true);
        } else {
          setError('Invalid email or password.');
        }

        return;
      }

      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      console.error('Login request failed:', error);
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResendVerification() {
    setIsResendingVerification(true);
    setResendMessage('');
    setResendSucceeded(false);

    try {
      const response = await fetch('/api/resend-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
        }),
      });

      const body: unknown = await response.json();
      const message =
        getResponseMessage(body) ??
        'We could not process the verification email request.';

      setResendMessage(message);
      setResendSucceeded(response.ok);
    } catch {
      setResendMessage(
        'Something went wrong while requesting the verification email.',
      );
    } finally {
      setIsResendingVerification(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-email">Email address</Label>

        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
          disabled={isLoading}
          className="h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="login-password">Password</Label>

          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <div className="relative">
          <Input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
            disabled={isLoading}
            className="h-11 pr-11"
          />

          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 transition-colors hover:text-slate-900"
          >
            {showPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          <p>{error}</p>

          {canResendVerification && (
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isResendingVerification}
              className="mt-2 inline-flex items-center gap-2 font-semibold text-red-800 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isResendingVerification && (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}

              {isResendingVerification
                ? 'Sending verification email...'
                : 'Resend verification email'}
            </button>
          )}
        </div>
      )}

      {resendMessage && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${
            resendSucceeded
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {resendSucceeded && (
            <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}

          <p>{resendMessage}</p>
        </div>
      )}

      <Button
        type="submit"
        disabled={isLoading}
        className="h-11 w-full bg-[#26332D] text-white hover:bg-[#34443d]"
      >
        {isLoading && (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        )}

        {isLoading ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}
