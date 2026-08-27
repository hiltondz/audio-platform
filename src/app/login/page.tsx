"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setPending(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-24">
      <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
        <Link href="/" className="mb-2 flex items-center gap-2 text-lg font-extrabold">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-blue" />
          <span className="brand-wordmark">NoxTune</span>
        </Link>
        <h1 className="text-2xl font-bold">Log in</h1>

        <label className="flex flex-col gap-1.5 text-sm">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-[10px] border border-card-border bg-transparent px-3.5 py-2.5 outline-none focus:border-brand-red/50"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-[10px] border border-card-border bg-transparent px-3.5 py-2.5 outline-none focus:border-brand-red/50"
          />
        </label>

        {error && <p className="text-sm text-brand-red">{error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="rounded-full btn-gradient px-5 py-2.5 text-sm font-bold disabled:opacity-50"
        >
          {pending ? "Logging in..." : "Log in"}
        </button>

        <p className="text-sm text-fg-muted">
          No account?{" "}
          <Link href="/signup" className="font-semibold text-brand-blue-text">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}
