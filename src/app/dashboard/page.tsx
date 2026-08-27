import { redirect } from "next/navigation";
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

      <div className="rounded-lg border border-dashed border-zinc-300 p-6 text-sm text-zinc-500 dark:border-zinc-700">
        TTS, STT, conversion, and vocal separation tools land here in the
        next phases. This shell just confirms auth, credits, and the
        database connection are wired up end to end.
      </div>
    </div>
  );
}
