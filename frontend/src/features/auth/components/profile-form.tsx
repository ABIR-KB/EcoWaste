"use client";

import { useEffect, useState, type FormEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Toast } from "@/components/ui/toast";
import { ApiClientError, apiClient } from "@/lib/api-client";
import type { User } from "@/lib/types";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function ProfileForm() {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;

    apiClient
      .get<{ user: User }>("/api/me")
      .then(({ user: loadedUser }) => {
        if (!active) return;
        setUser(loadedUser);
        setName(loadedUser.name);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setLoadError(
          caught instanceof ApiClientError
            ? caught.message
            : "Unable to load your profile.",
        );
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (!user) return;

    const changes: {
      name?: string;
      currentPassword?: string;
      newPassword?: string;
    } = {};

    if (name.trim() !== user.name) {
      changes.name = name.trim();
    }

    if (currentPassword || newPassword) {
      if (!currentPassword || !newPassword) {
        setError("Enter both your current and new password.");
        return;
      }
      changes.currentPassword = currentPassword;
      changes.newPassword = newPassword;
    }

    if (Object.keys(changes).length === 0) {
      setError("Nothing to update yet.");
      return;
    }

    setPending(true);

    try {
      const response = await apiClient.patch<{ user: User }>(
        "/api/me",
        changes,
      );
      setUser(response.user);
      setName(response.user.name);
      setCurrentPassword("");
      setNewPassword("");
      setSaved(true);
    } catch (caught) {
      setError(
        caught instanceof ApiClientError
          ? caught.message
          : "Unable to update your profile.",
      );
    } finally {
      setPending(false);
    }
  }

  if (loadError) {
    return (
      <Card>
        <CardContent>
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card>
        <CardContent>
          <p className="text-sm text-stone-500">Loading your profile…</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {saved ? (
        <Toast
          variant="success"
          title="Profile updated"
          onClose={() => setSaved(false)}
        >
          Your changes have been saved.
        </Toast>
      ) : null}

      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-eco-100 text-xl font-semibold text-eco-800">
              {initials(user.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold text-stone-950">
                  {user.name}
                </h2>
                <Badge variant={user.role === "OFFICER" ? "info" : "neutral"}>
                  {user.role === "OFFICER" ? "Officer" : "User"}
                </Badge>
              </div>
              <p className="mt-1 truncate text-sm text-stone-500">
                {user.email}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account details</CardTitle>
          </CardHeader>
          <CardContent>
            {error ? (
              <p
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Full name"
                name="name"
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <Input
                label="Email"
                name="email"
                type="email"
                value={user.email}
                readOnly
                disabled
                hint="Email changes are not available in this project."
              />

              <div className="border-t border-stone-100 pt-5">
                <h3 className="text-sm font-semibold text-stone-900">
                  Change password
                </h3>
                <p className="mt-1 text-sm text-stone-500">
                  Leave both fields blank to keep your current password.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Current password"
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) =>
                      setCurrentPassword(event.target.value)
                    }
                  />
                  <Input
                    label="New password"
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    hint="At least 8 characters."
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={pending}>
                  {pending ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
