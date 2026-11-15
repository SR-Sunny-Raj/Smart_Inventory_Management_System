import { requireAuth } from '@/lib/auth-guard';
import { LogoutButton } from '@/components/auth/logout-button';

export const instant = false;

export default async function DashboardPage() {
  const session = await requireAuth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-3xl font-bold">Welcome, {session.user.name}!</h1>

      <p>Email: {session.user.email}</p>
      <p>User ID: {session.user.id}</p>
      <p>Role: {session.user.role}</p>
      <LogoutButton />
    </main>
  );
}
