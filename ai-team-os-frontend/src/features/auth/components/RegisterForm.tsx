"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ApiClientError } from "@/lib/api-client";
import { registerUser } from "@/services/auth.service";
import type { PublicUser } from "@/types/api";

export function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [createdUser, setCreatedUser] = useState<PublicUser | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});
    setCreatedUser(null);

    try {
      const response = await registerUser({ name, email, password });
      setCreatedUser(response.data.user);
      setName("");
      setEmail("");
      setPassword("");
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        if (error.fieldErrors) {
          setFieldErrors(error.fieldErrors);
        }
      } else {
        setErrorMessage(
          "Unable to reach the backend API. Is the Fastify server running on port 5000?",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-6 shadow-sm"
    >
      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-1"
        >
          Full name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Parth Gupta"
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
        />
        {fieldErrors.name?.[0] && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.name[0]}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-1"
        >
          Work email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="parth@company.com"
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
        />
        {fieldErrors.email?.[0] && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.email[0]}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-1"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
        />
        {fieldErrors.password?.[0] && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.password[0]}
          </p>
        )}
      </div>

      {errorMessage && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300 space-y-1">
          <p>{errorMessage}</p>
          {errorMessage.toLowerCase().includes("already exists") && (
            <Link
              href="/login"
              className="inline-block text-xs font-medium underline underline-offset-4"
            >
              Sign in with this email instead →
            </Link>
          )}
        </div>
      )}

      {createdUser && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-200 space-y-1">
          <p className="font-medium">Account created successfully</p>
          <p className="text-xs font-mono break-all">
            ID: {createdUser.id} · {createdUser.email}
          </p>
          <p className="pt-1 text-xs">
            <Link href="/login" className="underline underline-offset-4 font-medium">
              Continue to sign in →
            </Link>
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition-colors cursor-pointer"
      >
        {submitting ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
