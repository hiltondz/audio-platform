import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  // The real authorization check lives here, not in proxy.ts — proxy
  // only does an optimistic session refresh (see src/proxy.ts).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: ledgerRows } = await supabase
    .from("credits_ledger")
    .select("amount")
    .eq("user_id", user.id);

  const creditBalance = (ledgerRows ?? []).reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Welcome back
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">{user.email}</p>
      </div>

      <div className="grid max-w-sm gap-1 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <span className="text-sm text-zinc-500">Credit balance</span>
        <span className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
          {creditBalance}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/dashboard/tts"
          className="rounded-lg border border-zinc-200 p-5 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
        >
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">
            Text to speech
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Turn text into a realistic voice, with speed and style controls.
          </p>
        </Link>
        <Link
          href="/dashboard/stt"
          className="rounded-lg border border-zinc-200 p-5 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
        >
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">
            Speech to text
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Upload audio or video and get a transcript back.
          </p>
        </Link>
      </div>

      <div className="rounded-lg border border-dashed border-zinc-300 p-6 text-sm text-zinc-500 dark:border-zinc-700">
        Media conversion and vocal separation land in Phase 4, once the
        background worker is in place. Subscriptions and credit purchases
        land in Phase 3.
      </div>
    </div>
  );
}
