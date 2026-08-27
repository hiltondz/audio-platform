"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    setPending(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    setDone(true);
  }

  if (done) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-24 text-center">
        <div className="max-w-sm">
          <h1 className="text-2xl font-bold">Check your email</h1>
          <p className="mt-2 text-sm text-fg-muted">
            We sent a confirmation link to {email}. Click it to activate your
            account, then log in.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-24">
      <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
        <Link href="/" className="mb-2 flex items-center gap-2 text-lg font-extrabold">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-blue" />
          <span className="brand-wordmark">NoxTune</span>
        </Link>
        <h1 className="text-2xl font-bold">Create an account</h1>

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
            minLength={8}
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
          {pending ? "Creating account..." : "Sign up"}
        </button>

        <p className="text-sm text-fg-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand-blue-text">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
