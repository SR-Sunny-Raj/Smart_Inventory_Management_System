import { MailWarning, ShieldCheck, UserRoundX, Users } from 'lucide-react';
import type { UserRole } from '@/app/generated/prisma/enums';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  getUsersForManagement,
  type ManagedUser,
} from '@/features/users/server/get-users-for-management';
import { UserAccessControls } from '@/components/users/user-access-controls';

export const instant = false;

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
});

const roleStyles: Record<UserRole, string> = {
  ADMIN: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  MANAGER: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  VIEWER: 'bg-slate-100 text-slate-700 ring-slate-600/20',
};

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  VIEWER: 'Viewer',
};

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'U'
  );
}

function getVerificationLabel(user: ManagedUser): string {
  if (user.isDemoAccount) {
    return 'Demo bypass';
  }

  if (user.emailVerifiedAt) {
    return 'Verified';
  }

  return 'Pending';
}

function getVerificationStyles(user: ManagedUser): string {
  if (user.isDemoAccount) {
    return 'bg-amber-50 text-amber-700 ring-amber-600/20';
  }

  if (user.emailVerifiedAt) {
    return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20';
  }

  return 'bg-red-50 text-red-700 ring-red-600/20';
}

export default async function UsersPage() {
  const { users } = await getUsersForManagement();

  const adminCount = users.filter((user) => user.role === 'ADMIN').length;

  const pendingVerificationCount = users.filter(
    (user) => !user.isDemoAccount && !user.emailVerifiedAt,
  ).length;

  const inactiveUserCount = users.filter((user) => !user.isActive).length;

  const summaryItems = [
    {
      title: 'Total users',
      value: users.length,
      description: 'Registered accounts',
      icon: Users,
      iconClassName: 'bg-emerald-50 text-emerald-700',
    },
    {
      title: 'Administrators',
      value: adminCount,
      description: 'Users with full access',
      icon: ShieldCheck,
      iconClassName: 'bg-violet-50 text-violet-700',
    },
    {
      title: 'Pending verification',
      value: pendingVerificationCount,
      description: 'Regular accounts awaiting email verification',
      icon: MailWarning,
      iconClassName: 'bg-amber-50 text-amber-700',
    },
    {
      title: 'Inactive users',
      value: inactiveUserCount,
      description: 'Accounts currently blocked',
      icon: UserRoundX,
      iconClassName: 'bg-red-50 text-red-700',
    },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <section
        aria-label="User account summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryItems.map((item) => {
          const Icon = item.icon;

          return (
            <Card
              key={item.title}
              className="gap-0 rounded-2xl border-slate-200/80 py-0 shadow-sm"
            >
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {item.title}
                  </p>

                  <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                    {item.value.toLocaleString()}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {item.description}
                  </p>
                </div>

                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${item.iconClassName}`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <Card className="mt-6 gap-0 overflow-hidden rounded-2xl border-slate-200/80 py-0 shadow-sm">
        <CardHeader className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <CardTitle className="text-base font-semibold text-slate-950">
            Registered users
          </CardTitle>

          <CardDescription>
            Review account roles, verification, and access status.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Users className="size-6" aria-hidden="true" />
              </div>

              <h2 className="mt-4 text-base font-semibold text-slate-950">
                No users found
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Registered accounts will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:hidden">
                {users.map((user) => (
                  <article
                    key={user.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
                        {getInitials(user.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">
                            {user.name}
                          </h3>
                          {user.isCurrentUser && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                              You
                            </span>
                          )}
                        </div>
                        <p className="mt-1 break-all text-xs text-slate-500">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Role
                        </dt>
                        <dd className="mt-1">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${roleStyles[user.role]}`}
                          >
                            {roleLabels[user.role]}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Access
                        </dt>
                        <dd className="mt-1">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              user.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Account
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {user.isDemoAccount ? 'Demo' : 'Standard'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Email
                        </dt>
                        <dd className="mt-1">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getVerificationStyles(user)}`}
                          >
                            {getVerificationLabel(user)}
                          </span>
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[0.6875rem] font-semibold uppercase tracking-wider text-slate-400">
                          Registered
                        </dt>
                        <dd className="mt-1 text-sm text-slate-700">
                          {dateFormatter.format(new Date(user.createdAt))}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <UserAccessControls
                        userId={user.id}
                        userName={user.name}
                        role={user.role}
                        isActive={user.isActive}
                        isCurrentUser={user.isCurrentUser}
                      />
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-275 border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th
                      scope="col"
                      className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:px-6"
                    >
                      User
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Role
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Account type
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Email status
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Access
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Registered
                    </th>

                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700">
                            {getInitials(user.name)}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="max-w-56 truncate text-sm font-semibold text-slate-900">
                                {user.name}
                              </p>

                              {user.isCurrentUser && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                                  You
                                </span>
                              )}
                            </div>

                            <p className="mt-0.5 max-w-64 truncate text-xs text-slate-500">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${roleStyles[user.role]}`}
                        >
                          {roleLabels[user.role]}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span className="text-sm text-slate-700">
                          {user.isDemoAccount ? 'Demo' : 'Standard'}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getVerificationStyles(user)}`}
                        >
                          {getVerificationLabel(user)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            user.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                        {dateFormatter.format(new Date(user.createdAt))}
                      </td>
                      <td className="px-4 py-4">
                        <UserAccessControls
                          userId={user.id}
                          userName={user.name}
                          role={user.role}
                          isActive={user.isActive}
                          isCurrentUser={user.isCurrentUser}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
