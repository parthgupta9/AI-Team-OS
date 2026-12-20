import Link from "next/link";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="flex-1 bg-zinc-50 dark:bg-black text-zinc-900 dark:text-zinc-100">
      <div className="mx-auto max-w-md px-6 py-16 space-y-6">
        <div className="space-y-2">
          <Link
            href="/"
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
          >
            ← Back to home
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create your account
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Register a new user in PostgreSQL via the Fastify backend.
          </p>
        </div>

        <RegisterForm />
      </div>
    </main>
  );
}
