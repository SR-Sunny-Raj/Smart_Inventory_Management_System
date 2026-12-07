import {
  BadgeCheck,
  CalendarDays,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { AccountPasswordForm } from '@/components/settings/account-password-form';
import { AccountProfileForm } from '@/components/settings/account-profile-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getAccountSettings } from '@/features/settings/server/get-account-settings';

export const instant = false;

const accountDateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeZone: 'Asia/Kolkata',
});

const roleLabels = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  VIEWER: 'Viewer',
} as const;

const roleStyles = {
  ADMIN: 'bg-violet-50 text-violet-700',
  MANAGER: 'bg-blue-50 text-blue-700',
  VIEWER: 'bg-slate-100 text-slate-700',
} as const;

export default async function SettingsPage() {
  const account = await getAccountSettings();

  if (!account) {
    return (
      <div className="mx-auto flex min-h-112 w-full max-w-7xl items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-700">
            <ShieldAlert className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">
            Account unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Your account could not be loaded. Sign out and sign in again before
            retrying.
          </p>
        </div>
      </div>
    );
  }

  const isVerified = account.isDemoAccount || account.emailVerifiedAt !== null;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div>
        <p className="text-sm font-medium text-slate-500">
          Account preferences
        </p>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
          Settings
        </h1>

        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Review your account identity, update your display name, and manage
          password security.
        </p>
      </div>

      {account.isDemoAccount && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          This is a shared demo account. Identity and password changes are
          disabled so portfolio access remains available to other visitors.
        </div>
      )}

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Account overview
          </CardTitle>

          <CardDescription>
            Identity, access level, and account verification status.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <UserRound className="size-5" aria-hidden="true" />
            </div>

            <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-500">
              Display name
            </p>

            <p className="mt-1 truncate text-sm font-semibold text-slate-950">
              {account.name}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Mail className="size-5" aria-hidden="true" />
            </div>

            <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-500">
              Email address
            </p>

            <p className="mt-1 truncate text-sm font-semibold text-slate-950">
              {account.email}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </div>

            <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-500">
              Access role
            </p>

            <span
              className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${roleStyles[account.role]}`}
            >
              {roleLabels[account.role]}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <CalendarDays className="size-5" aria-hidden="true" />
            </div>

            <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-500">
              Member since
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-950">
              {accountDateFormatter.format(new Date(account.createdAt))}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6 gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <div
              className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                isVerified
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              <BadgeCheck className="size-5" aria-hidden="true" />
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-950">
                {account.isDemoAccount
                  ? 'Demo account'
                  : isVerified
                    ? 'Email verified'
                    : 'Email verification required'}
              </p>

              <p className="mt-1 text-sm leading-6 text-slate-600">
                {account.isDemoAccount
                  ? 'Demo accounts use a controlled verification bypass and remain clearly identified.'
                  : isVerified
                    ? 'Your email address has been verified for account access.'
                    : 'Verify your email address to maintain account access.'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${
              isVerified
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {account.isDemoAccount
              ? 'Demo'
              : isVerified
                ? 'Verified'
                : 'Pending'}
          </span>
        </CardContent>
      </Card>

      <section
        aria-label="Account management"
        className="mt-6 grid gap-6 xl:grid-cols-2 xl:items-start"
      >
        <AccountProfileForm
          initialName={account.name}
          isDemoAccount={account.isDemoAccount}
        />

        <AccountPasswordForm isDemoAccount={account.isDemoAccount} />
      </section>
    </div>
  );
}
