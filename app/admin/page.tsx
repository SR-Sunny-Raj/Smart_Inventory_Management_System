import { requireRole } from '@/lib/auth-guard';
import { UserRole } from '@/app/generated/prisma/enums';

export default async function AdminPage() {
  const session = await requireRole(UserRole.ADMIN);

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Admin Panel</h1>

      <p>Welcome, {session.user.name}!</p>

      <p>Your role: {session.user.role}</p>
    </main>
  );
}
