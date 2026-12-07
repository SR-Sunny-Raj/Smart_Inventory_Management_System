'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { ChevronDown, LoaderCircle, LogOut, ShieldCheck } from 'lucide-react';
import type { UserRole } from '@/app/generated/prisma/enums';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type UserMenuProps = {
  userName: string;
  userEmail: string;
  userRole: UserRole;
};

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrator',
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

export function UserMenu({ userName, userEmail, userRole }: UserMenuProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const initials = getInitials(userName);
  const roleLabel = roleLabels[userRole];

  async function handleSignOut() {
    setIsSigningOut(true);
    setSignOutError('');

    try {
      await signOut({
        redirectTo: '/login',
      });
    } catch {
      setSignOutError('We could not sign you out. Please try again.');
      setIsSigningOut(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open user menu"
        className="group flex min-w-0 items-center gap-2 rounded-xl border border-transparent p-1.5 text-left outline-none transition-colors hover:border-slate-200 hover:bg-slate-50 focus-visible:border-emerald-500 focus-visible:ring-3 focus-visible:ring-emerald-500/20 sm:gap-3 sm:pr-2.5"
      >
        <Avatar size="lg">
          <AvatarFallback className="bg-emerald-100 font-semibold text-emerald-700">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="hidden min-w-0 sm:block">
          <p className="max-w-36 truncate text-sm font-semibold text-slate-900">
            {userName}
          </p>

          <p className="max-w-36 truncate text-xs text-slate-500">
            {roleLabel}
          </p>
        </div>

        <ChevronDown
          className="hidden size-4 text-slate-400 transition-transform group-data-popup-open:rotate-180 sm:block"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-72 p-2">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-2">
            <span className="block truncate text-sm font-semibold text-slate-900">
              {userName}
            </span>

            <span className="mt-0.5 block truncate text-xs font-normal text-slate-500">
              {userEmail}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <div className="mx-1 my-1 flex items-center gap-2 rounded-lg bg-emerald-50 px-2.5 py-2 text-emerald-800">
          <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />

          <span className="text-xs font-semibold">{roleLabel}</span>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isSigningOut}
          onClick={handleSignOut}
          className="min-h-9 px-2.5"
        >
          {isSigningOut ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : (
            <LogOut aria-hidden="true" />
          )}

          {isSigningOut ? 'Signing out...' : 'Sign out'}
        </DropdownMenuItem>

        {signOutError && (
          <p role="alert" className="px-2 py-2 text-xs leading-5 text-red-600">
            {signOutError}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
