import Link from 'next/link';
import { CheckCircle2, CircleAlert, Clock3, MailCheck } from 'lucide-react';

type VerificationPageProps = {
  searchParams: Promise<{
    token?: string | string[];
    status?: string | string[];
  }>;
};

type ResultContent = {
  icon: typeof CheckCircle2;
  iconClassName: string;
  title: string;
  description: string;
};

const verificationResults: Record<string, ResultContent> = {
  verified: {
    icon: CheckCircle2,
    iconClassName: 'bg-emerald-100 text-emerald-700',
    title: 'Email verified',
    description:
      'Your email address has been verified successfully. You can now sign in to your account.',
  },
  'already-verified': {
    icon: MailCheck,
    iconClassName: 'bg-emerald-100 text-emerald-700',
    title: 'Email already verified',
    description:
      'Your email address has already been verified. You can continue to the sign-in page.',
  },
  expired: {
    icon: Clock3,
    iconClassName: 'bg-amber-100 text-amber-700',
    title: 'Verification link expired',
    description:
      'This verification link has expired. You will need to request a new verification email.',
  },
  invalid: {
    icon: CircleAlert,
    iconClassName: 'bg-red-100 text-red-700',
    title: 'Invalid verification link',
    description: 'This verification link is invalid or has already been used.',
  },
};

function isValidTokenFormat(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export default async function VerifyEmailPage({
  searchParams,
}: VerificationPageProps) {
  const query = await searchParams;
  const token = typeof query.token === 'string' ? query.token : null;
  const status = typeof query.status === 'string' ? query.status : null;

  const resultContent = status
    ? (verificationResults[status] ?? verificationResults.invalid)
    : null;

  if (resultContent) {
    const Icon = resultContent.icon;

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div
            className={`mx-auto flex size-14 items-center justify-center rounded-full ${resultContent.iconClassName}`}
          >
            <Icon className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-950">
            {resultContent.title}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {resultContent.description}
          </p>

          <Link
            href="/login"
            className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#26332D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34443d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            Continue to sign in
          </Link>
        </div>
      </main>
    );
  }

  if (!token || !isValidTokenFormat(token)) {
    const invalidResult = verificationResults.invalid;
    const Icon = invalidResult.icon;

    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div
            className={`mx-auto flex size-14 items-center justify-center rounded-full ${invalidResult.iconClassName}`}
          >
            <Icon className="size-7" aria-hidden="true" />
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-950">
            {invalidResult.title}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {invalidResult.description}
          </p>

          <Link
            href="/login"
            className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#26332D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34443d]"
          >
            Return to sign in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <MailCheck className="size-7" aria-hidden="true" />
        </div>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-950">
          Verify your email
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          Confirm your email address to activate your Smart Inventory account.
          Verification links expire after one hour.
        </p>

        <form action="/api/verify-email" method="post" className="mt-7">
          <input type="hidden" name="token" value={token} />

          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#26332D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#34443d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            Verify email address
          </button>
        </form>

        <p className="mt-5 text-xs leading-5 text-slate-500">
          If you did not create this account, you can safely close this page.
        </p>
      </div>
    </main>
  );
}
