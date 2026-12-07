'use client';

import { useState, type FormEvent } from 'react';
import { Save, UserRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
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

type AccountProfileFormProps = {
  initialName: string;
  isDemoAccount: boolean;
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

export function AccountProfileForm({
  initialName,
  isDemoAccount,
}: AccountProfileFormProps) {
  const router = useRouter();

  const [name, setName] = useState(initialName);

  const [isSaving, setIsSaving] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isDemoAccount) {
      return;
    }

    const normalizedName = name.trim();

    if (normalizedName.length < 2 || normalizedName.length > 100) {
      setFormError('Name must contain between 2 and 100 characters.');
      setSuccessMessage(null);
      return;
    }

    setIsSaving(true);
    setFormError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch('/api/settings/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: normalizedName,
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
          hasApiMessage(responseBody)
            ? responseBody.message
            : 'We could not update your profile.',
        );
        return;
      }

      setName(normalizedName);
      setSuccessMessage(
        hasApiMessage(responseBody)
          ? responseBody.message
          : 'Your profile was updated.',
      );

      router.refresh();
    } catch (error) {
      console.error('Profile update request failed:', error);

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
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <UserRound className="size-5" aria-hidden="true" />
          </div>

          <div>
            <CardTitle className="text-base font-semibold text-slate-950">
              Profile information
            </CardTitle>

            <CardDescription className="mt-1">
              Update the name displayed throughout the application.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="grid gap-5">
          {isDemoAccount && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-800">
              Demo account identity is read-only so the shared portfolio
              credentials remain available to other visitors.
            </div>
          )}

          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="account-name">Display name</Label>

              <span className="text-xs text-slate-500">{name.length}/100</span>
            </div>

            <Input
              id="account-name"
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setFormError(null);
                setSuccessMessage(null);
              }}
              minLength={2}
              maxLength={100}
              autoComplete="name"
              disabled={isSaving || isDemoAccount}
              required
            />

            <p className="text-xs text-slate-500">
              This name appears in the application header, activity history, and
              audit records.
            </p>
          </div>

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
            <Button
              type="submit"
              disabled={
                isSaving || isDemoAccount || name.trim() === initialName
              }
            >
              <Save aria-hidden="true" />

              {isSaving ? 'Saving...' : 'Save profile'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
