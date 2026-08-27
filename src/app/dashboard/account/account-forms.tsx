"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { updateDisplayName } from "@/app/actions/account";

export function ProfileForm({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setSaved(false);
    const formData = new FormData();
    formData.set("displayName", name);
    const result = await updateDisplayName(formData);
    setPending(false);
    if (!result.error) setSaved(true);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-semibold text-fg-muted">Display name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="How should we address you?"
          className="rounded-[10px] border border-card-border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-brand-red/50"
        />
      </label>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-full btn-gradient px-5 py-2 text-sm font-bold disabled:opacity-50"
        >
          {pending ? "Saving..." : "Save changes"}
        </button>
        {saved && <span className="text-xs font-semibold text-brand-blue-text">Saved</span>}
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }

    setPending(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setPassword("");
    setConfirm("");
    setSaved(true);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-semibold text-fg-muted">New password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            className="rounded-[10px] border border-card-border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-brand-red/50"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-semibold text-fg-muted">Confirm new password</span>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            minLength={8}
            className="rounded-[10px] border border-card-border bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-brand-red/50"
          />
        </label>
      </div>
      {error && <p className="text-sm text-brand-red">{error}</p>}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-full btn-gradient px-5 py-2 text-sm font-bold disabled:opacity-50"
        >
          {pending ? "Updating..." : "Update password"}
        </button>
        {saved && <span className="text-xs font-semibold text-brand-blue-text">Password updated</span>}
      </div>
    </form>
  );
}

export function DeleteAccountForm() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setError(null);
    setPending(true);
    const response = await fetch("/api/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: confirmText }),
    });
    setPending(false);

    if (!response.ok) {
      setError("Something went wrong deleting your account. Try again or contact support.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded-full border border-brand-red/50 bg-brand-red/10 px-5 py-2 text-sm font-bold text-brand-red"
      >
        Delete account
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-brand-red/40 bg-brand-red/5 p-4">
      <p className="text-sm">
        Type <strong>DELETE</strong> to permanently remove your account, credits, and
        generation history. This can&apos;t be undone.
      </p>
      <input
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
        placeholder="DELETE"
        className="w-40 rounded-[10px] border border-brand-red/40 bg-transparent px-3.5 py-2 text-sm outline-none"
      />
      {error && <p className="text-sm text-brand-red">{error}</p>}
      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={handleDelete}
          disabled={confirmText !== "DELETE" || pending}
          className="rounded-full bg-brand-red px-5 py-2 text-sm font-bold text-white disabled:opacity-40"
        >
          {pending ? "Deleting..." : "Permanently delete"}
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            setConfirmText("");
          }}
          className="rounded-full border border-card-border-hi px-5 py-2 text-sm font-semibold"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
