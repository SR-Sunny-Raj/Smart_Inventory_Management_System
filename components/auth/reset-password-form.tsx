'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ResetPasswordFormProps = {
  token: string;
};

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

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [newPassword, setNewPassword] = useState('');

  const [confirmPassword, setConfirmPassword] = useState('');

  const [showNewPassword, setShowNewPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formError, setFormError] = useState('');

  const [resetSucceeded, setResetSucceeded] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (newPassword.length < 8 || newPassword.length > 72) {
      setFormError('New password must contain between 8 and 72 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('New passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      const response = await fetch('/api/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          newPassword,
          confirmPassword,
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

      if (!response.ok) {
        setFormError(
          getResponseMessage(responseBody) ??
            'We could not reset your password.',
        );
        return;
      }

      setNewPassword('');
      setConfirmPassword('');
      setResetSucceeded(true);
    } catch (error) {
      console.error('Password reset request failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (resetSucceeded) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </div>

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">
            Password reset complete
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Your password was updated and previous sessions were invalidated.
          </p>
        </div>

        <Link
          href="/login?passwordReset=true"
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#26332D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34443d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="reset-new-password">New password</Label>

        <div className="relative">
          <Input
            id="reset-new-password"
            name="newPassword"
            type={showNewPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setFormError('');
            }}
            placeholder="Enter a new password"
            minLength={8}
            maxLength={72}
            disabled={isSubmitting}
            className="h-11 pr-11"
            required
          />

          <button
            type="button"
            onClick={() => setShowNewPassword((current) => !current)}
            aria-label={
              showNewPassword ? 'Hide new password' : 'Show new password'
            }
            aria-pressed={showNewPassword}
            disabled={isSubmitting}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 transition-colors hover:text-slate-900 disabled:opacity-50"
          >
            {showNewPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reset-confirm-password">Confirm new password</Label>

        <div className="relative">
          <Input
            id="reset-confirm-password"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setFormError('');
            }}
            placeholder="Repeat the new password"
            minLength={8}
            maxLength={72}
            disabled={isSubmitting}
            className="h-11 pr-11"
            required
          />

          <button
            type="button"
            onClick={() => setShowConfirmPassword((current) => !current)}
            aria-label={
              showConfirmPassword
                ? 'Hide confirmed password'
                : 'Show confirmed password'
            }
            aria-pressed={showConfirmPassword}
            disabled={isSubmitting}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 transition-colors hover:text-slate-900 disabled:opacity-50"
          >
            {showConfirmPassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <p className="text-xs leading-5 text-slate-500">
        Use between 8 and 72 characters. Your new password must differ from the
        current password.
      </p>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          <p>{formError}</p>

          {(formError.includes('expired') ||
            formError.includes('invalid') ||
            formError.includes('already been used')) && (
            <Link
              href="/forgot-password"
              className="mt-2 inline-flex font-semibold text-red-800 underline-offset-4 hover:underline"
            >
              Request a new reset link
            </Link>
          )}
        </div>
      )}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full bg-[#26332D] text-white hover:bg-[#34443d]"
      >
        {isSubmitting && (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        )}

        {isSubmitting ? 'Resetting password...' : 'Reset password'}
      </Button>
    </form>
  );
}
