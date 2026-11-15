'use client';

import { signOut } from 'next-auth/react';

export function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ redirectTo: '/login' })}
      className="rounded-md border px-4 py-2"
    >
      Sign out
    </button>
  );
}
