import { LoginForm } from '@/components/auth/login-form';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl border p-8">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold">Smart Inventory Management</h1>
          <p className="text-muted-foreground">Sign in to your account</p>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
