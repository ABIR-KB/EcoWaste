"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { User } from "@/lib/types";

export function LoginForm({ justRegistered = false }: { justRegistered?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const { user } = await apiClient.post<{ user: User }>(
        "/api/auth/login",
        {
          email,
          password,
        },
      );

      window.location.replace(
        user.role === "OFFICER" ? "/officer/dashboard" : "/marketplace",
      );
    } catch (caught) {
      setError(
        caught instanceof ApiClientError
          ? caught.message
          : "Unable to sign in. Please try again.",
      );
      setPending(false);
    }
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
      <div>
        <p className="text-sm font-semibold text-eco-700">Welcome back</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-950">
          Sign in to EcoWaste
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          List materials, reserve lots and keep track of handovers.
        </p>
      </div>

      {justRegistered ? (
        <p role="status" className="mt-5 rounded-lg border border-eco-200 bg-eco-50 px-3 py-2 text-sm text-eco-800">
          Account created. Sign in with your new credentials.
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Your password"
        />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-stone-500">
        New here?{" "}
        <Link
          href="/register"
          className="font-medium text-eco-700 hover:underline"
        >
          Create an account
        </Link>
      </p>

      <div className="mt-6 rounded-xl border border-dashed border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-500">
        <p className="font-semibold text-stone-700">Seed accounts</p>
        <p className="mt-1">User: user1@ecowaste.test · User1234!</p>
        <p>Officer: officer@ecowaste.test · Officer123!</p>
      </div>
    </div>
  );
}
