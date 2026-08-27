import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm, PasswordForm, DeleteAccountForm } from "./account-forms";

export default async function AccountSettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, stripe_customer_id, created_at")
    .eq("id", user.id)
    .single();

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      })
    : null;

  const lastSignIn = user.last_sign_in_at
    ? new Date(user.last_sign_in_at).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  const initials =
    (profile?.display_name?.trim() || user.email || "?")
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p: string) => p[0]?.toUpperCase())
      .join("") || "?";

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Account settings</h1>
        <p className="mt-1 max-w-lg text-fg-muted">
          Manage your profile, login, and security.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:sticky lg:top-24 lg:flex-col lg:overflow-visible">
          <Link
            href="/dashboard/settings"
            className="whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold text-fg-muted hover:text-fg"
          >
            🎨 Appearance
          </Link>
          <span className="whitespace-nowrap rounded-xl border border-card-border bg-card px-3.5 py-2.5 text-sm font-semibold">
            👤 Account
          </span>
        </nav>

        <div className="flex flex-col gap-5">
          <div className="card-surface p-7">
            <h3 className="text-base font-bold">Profile</h3>
            <p className="mt-1 mb-5 text-sm text-fg-subtle">
              This is used across NoxTune and in support conversations.
            </p>
            <div className="mb-6 flex items-center gap-4">
              <span
                className="flex h-16 w-16 flex-none items-center justify-center rounded-full text-xl font-bold text-white"
                style={{ backgroundImage: "linear-gradient(135deg, #FF1E1E, #FF6B6B)" }}
              >
                {initials}
              </span>
              <div>
                <div className="font-bold">{profile?.display_name || user.email}</div>
                {memberSince && (
                  <div className="text-xs text-fg-subtle">Member since {memberSince}</div>
                )}
              </div>
            </div>
            <ProfileForm initialName={profile?.display_name ?? ""} />
            <div className="mt-5 border-t border-card-border pt-5">
              <span className="text-xs font-semibold text-fg-muted">Email address</span>
              <div className="mt-1 flex items-center gap-2 text-sm">
                {user.email}
                {user.email_confirmed_at && (
                  <span className="rounded-full border border-brand-blue/30 bg-brand-blue/10 px-2 py-0.5 text-[10px] font-bold text-brand-blue-text">
                    ✓ Verified
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="card-surface p-7">
            <h3 className="text-base font-bold">Password</h3>
            <p className="mt-1 mb-5 text-sm text-fg-subtle">
              Change your password. You&apos;ll stay signed in on this device.
            </p>
            <PasswordForm />
          </div>

          <div className="card-surface p-7">
            <h3 className="text-base font-bold">Connected account</h3>
            <p className="mt-1 mb-5 text-sm text-fg-subtle">
              Your billing identity linked through Stripe.
            </p>
            <div className="flex items-center justify-between border-t border-card-border pt-4 text-sm">
              <div>
                <div className="font-semibold">Stripe customer</div>
                <div className="text-xs text-fg-subtle">
                  {profile?.stripe_customer_id
                    ? `${profile.stripe_customer_id.slice(0, 8)}••••••`
                    : "No billing account yet — buy credits or subscribe to create one."}
                </div>
              </div>
              <Link
                href="/dashboard/billing"
                className="rounded-full border border-card-border-hi px-4 py-2 text-xs font-bold"
              >
                Manage billing
              </Link>
            </div>
            {lastSignIn && (
              <div className="mt-3 border-t border-card-border pt-4 text-xs text-fg-subtle">
                Last signed in {lastSignIn}
              </div>
            )}
          </div>

          <div
            className="rounded-2xl border p-7"
            style={{
              borderColor: "rgba(255,30,30,.3)",
              backgroundImage: "linear-gradient(135deg, rgba(255,30,30,.08), rgba(255,30,30,.02))",
            }}
          >
            <h3 className="text-base font-bold text-brand-red">Danger zone</h3>
            <p className="mt-1 mb-5 text-sm text-fg-subtle">
              Deleting your account permanently removes your credits, generation
              history, and billing records. This can&apos;t be undone.
            </p>
            <DeleteAccountForm />
          </div>
        </div>
      </div>
    </div>
  );
}
