'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';

type AccountPasswordFormProps = {
  isDemoAccount: boolean;
};

type PasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const emptyPasswordValues: PasswordValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function hasApiMessage(value: unknown): value is {
  message: string;
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function AccountPasswordForm({
  isDemoAccount,
}: AccountPasswordFormProps) {
  const [values, setValues] = useState<PasswordValues>(emptyPasswordValues);

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const router = useRouter();

  function updateValue(field: keyof PasswordValues, value: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));

    setFormError(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isDemoAccount) {
      return;
    }

    if (!values.currentPassword) {
      setFormError('Enter your current password.');
      return;
    }

    if (values.newPassword.length < 8 || values.newPassword.length > 72) {
      setFormError('New password must contain between 8 and 72 characters.');
      return;
    }

    if (values.newPassword !== values.confirmPassword) {
      setFormError('New passwords do not match.');
      return;
    }

    if (values.currentPassword === values.newPassword) {
      setFormError(
        'New password must be different from your current password.',
      );
      return;
    }

    setIsSaving(true);
    setFormError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch('/api/settings/password', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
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
          hasApiMessage(responseBody)
            ? responseBody.message
            : 'We could not change your password.',
        );
        return;
      }

      setValues(emptyPasswordValues);

      try {
        await signOut({
          redirectTo: '/login?passwordChanged=true',
        });
      } catch (error) {
        console.error(
          'Automatic sign-out after password change failed:',
          error,
        );

        router.replace('/login?passwordChanged=true');
        router.refresh();
      }
    } catch (error) {
      console.error('Password change request failed:', error);

      setFormError(
        'We could not reach the server. Check your connection and try again.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
      <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <KeyRound className="size-5" aria-hidden="true" />
          </div>

          <div>
            <CardTitle className="text-base font-semibold text-slate-950">
              Change password
            </CardTitle>

            <CardDescription className="mt-1">
              Confirm your current password before choosing a new one.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="grid gap-5">
          {isDemoAccount && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
              Demo account passwords cannot be changed. This protects shared
              portfolio access.
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="current-password">Current password</Label>

            <div className="relative">
              <Input
                id="current-password"
                name="currentPassword"
                type={showCurrentPassword ? 'text' : 'password'}
                value={values.currentPassword}
                onChange={(event) =>
                  updateValue('currentPassword', event.target.value)
                }
                autoComplete="current-password"
                maxLength={72}
                disabled={isSaving || isDemoAccount}
                required
                className="pr-11"
              />

              <button
                type="button"
                onClick={() =>
                  setShowCurrentPassword((currentValue) => !currentValue)
                }
                aria-label={
                  showCurrentPassword
                    ? 'Hide current password'
                    : 'Show current password'
                }
                aria-pressed={showCurrentPassword}
                disabled={isSaving || isDemoAccount}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 transition-colors hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {showCurrentPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="new-password">New password</Label>

              <Input
                id="new-password"
                name="newPassword"
                type="text"
                value={values.newPassword}
                onChange={(event) =>
                  updateValue('newPassword', event.target.value)
                }
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                disabled={isSaving || isDemoAccount}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>

              <Input
                id="confirm-password"
                name="confirmPassword"
                type="text"
                value={values.confirmPassword}
                onChange={(event) =>
                  updateValue('confirmPassword', event.target.value)
                }
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                disabled={isSaving || isDemoAccount}
                required
              />
            </div>
          </div>

          <p className="text-xs leading-5 text-slate-500">
            Use at least 8 characters. Passwords are hashed with bcrypt and are
            never stored in plain text.
          </p>

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {formError}
            </p>
          )}

          {successMessage && (
            <p
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
            >
              {successMessage}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={isSaving || isDemoAccount}>
              <KeyRound aria-hidden="true" />

              {isSaving ? 'Changing password...' : 'Change password'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
