import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SettingsAppearance } from "./settings-appearance";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>
        <p className="mt-1 max-w-lg text-fg-muted">
          Control how NoxTune looks and behaves for you.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:sticky lg:top-24 lg:flex-col lg:overflow-visible">
          <span className="whitespace-nowrap rounded-xl border border-card-border bg-card px-3.5 py-2.5 text-sm font-semibold">
            🎨 Appearance
          </span>
          <Link
            href="/dashboard/account"
            className="whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold text-fg-muted hover:text-fg"
          >
            👤 Account
          </Link>
        </nav>

        <div className="flex flex-col gap-5">
          <SettingsAppearance />

          <div className="rounded-2xl border border-dashed border-card-border p-6 text-sm text-fg-subtle">
            Notification preferences and generation defaults are coming in a later
            update — nothing here yet that isn&apos;t real.
          </div>
        </div>
      </div>
    </div>
  );
}
