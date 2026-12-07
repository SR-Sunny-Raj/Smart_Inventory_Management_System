'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Eye, EyeOff, LoaderCircle, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type RegistrationResult =
  | {
      type: 'demo';
      email: string;
    }
  | {
      type: 'verification-required';
      email: string;
    }
  | null;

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

function requiresVerification(body: unknown): boolean {
  return (
    typeof body === 'object' &&
    body !== null &&
    'requiresEmailVerification' in body &&
    body.requiresEmailVerification === true
  );
}

export function RegisterForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationResult, setRegistrationResult] =
    useState<RegistrationResult>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
          confirmPassword,
        }),
      });

      const body: unknown = await response.json();
      const message = getResponseMessage(body);

      if (!response.ok) {
        setError(
          message ?? 'We could not create your account. Please try again.',
        );
        return;
      }

      setRegistrationResult({
        type: requiresVerification(body) ? 'verification-required' : 'demo',
        email,
      });
    } catch {
      setError('Something went wrong while creating your account.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (registrationResult) {
    const verificationRequired =
      registrationResult.type === 'verification-required';

    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <MailCheck className="size-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">
            {verificationRequired ? 'Check your email' : 'Demo account created'}
          </h2>

          <p className="text-sm leading-6 text-slate-600">
            {verificationRequired
              ? `We sent a verification link to ${registrationResult.email}.`
              : 'Your privacy-friendly demo account is ready. You can sign in immediately.'}
          </p>
        </div>

        {verificationRequired && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
            The verification link expires after one hour.
          </p>
        )}

        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#26332D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34443d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="name">Full name</Label>

        <Input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Alex Morgan"
          minLength={2}
          maxLength={100}
          required
          disabled={isSubmitting}
          className="h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="register-email">Email address</Label>

        <Input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="alex@example.com"
          required
          disabled={isSubmitting}
          className="h-11"
        />

        <p className="text-xs leading-5 text-slate-500">
          For privacy-friendly demo access, use any unique address ending in{' '}
          <span className="font-semibold text-emerald-700">@demo.test</span>.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="register-password">Password</Label>

        <div className="relative">
          <Input
            id="register-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            minLength={8}
            maxLength={72}
            required
            disabled={isSubmitting}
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

      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirm password</Label>

        <div className="relative">
          <Input
            id="confirm-password"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Enter your password again"
            minLength={8}
            maxLength={72}
            required
            disabled={isSubmitting}
            aria-invalid={
              confirmPassword.length > 0 && password !== confirmPassword
            }
            className="h-11 pr-11"
          />

          <button
            type="button"
            onClick={() => setShowConfirmPassword((current) => !current)}
            aria-label={
              showConfirmPassword
                ? 'Hide password confirmation'
                : 'Show password confirmation'
            }
            aria-pressed={showConfirmPassword}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 transition-colors hover:text-slate-900"
          >
            {showConfirmPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full bg-[#26332D] text-white hover:bg-[#34443d]"
      >
        {isSubmitting && (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        )}

        {isSubmitting ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
  );
}
