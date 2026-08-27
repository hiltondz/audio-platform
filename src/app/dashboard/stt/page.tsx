import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SttForm } from "./stt-form";

export default async function SttPage() {
  const supabase = await createClient();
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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Speech to text
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Upload an audio or video file (up to 20MB) and get a transcript.
        </p>
      </div>

      <SttForm initialBalance={creditBalance} />
    </div>
  );
}
