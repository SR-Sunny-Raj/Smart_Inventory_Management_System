'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { LoaderCircle, MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function getResponseMessage(value: unknown): string | null {
  if (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  ) {
    return value.message;
  }

  return null;
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formError, setFormError] = useState('');

  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    setFormError('');
    setSuccessMessage('');

    try {
      const response = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
        }),
      });

      let responseBody: unknown;

      try {
        responseBody = await response.json();
      } catch {
        setFormError(
          'The server returned an invalid response. Please try again.',
        );
        return;
      }

      const message = getResponseMessage(responseBody);

      if (!response.ok) {
        setFormError(
          message ?? 'We could not process your password reset request.',
        );
        return;
      }

      setSuccessMessage(
        message ??
          'If an eligible account exists for that email, a password reset link has been sent.',
      );
    } catch (error) {
      console.error('Forgot-password request failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (successMessage) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <MailCheck className="size-7" aria-hidden="true" />
        </div>

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">
            Check your email
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            {successMessage}
          </p>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          Reset links expire after one hour and can be used only once.
        </div>

        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#26332D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34443d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
        Shared and @demo.test accounts do not support password recovery. Use{' '}
        <span className="font-semibold">Demo@12345</span> for the seeded demo
        accounts, or register with a real email address to test password
        recovery.
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="forgot-password-email">Email address</Label>

          <Input
            id="forgot-password-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFormError('');
            }}
            placeholder="you@example.com"
            disabled={isSubmitting}
            className="h-11"
            required
          />

          <p className="text-xs leading-5 text-slate-500">
            Enter the verified email address associated with your account.
          </p>
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            {formError}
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

          {isSubmitting ? 'Sending reset link...' : 'Send reset link'}
        </Button>
      </form>
    </div>
  );
}
