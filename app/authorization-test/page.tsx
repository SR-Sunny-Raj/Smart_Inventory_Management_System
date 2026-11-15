import { requirePermission } from '@/lib/auth-guard';

export const instant = false;

export default async function AuthorizationTestPage() {
  const session = await requirePermission('products:create');

  return (
    <main className="p-8">
      <h1>Permission Test Passed!</h1>
      <p>Welcome, {session.user.name}</p>
      <p>Role: {session.user.role}</p>
    </main>
  );
}
