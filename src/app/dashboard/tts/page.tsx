import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { elevenlabs } from "@/lib/elevenlabs";
import { TtsForm } from "./tts-form";

export default async function TtsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: ledgerRows }, voicesResult] = await Promise.all([
    supabase.from("credits_ledger").select("amount").eq("user_id", user.id),
    elevenlabs.voices.getAll().catch(() => null),
  ]);

  const creditBalance = (ledgerRows ?? []).reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  const voices = (voicesResult?.voices ?? []).map((voice) => ({
    id: voice.voiceId,
    name: voice.name ?? voice.voiceId,
    previewUrl: voice.previewUrl ?? null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Text to speech
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          {voices.length > 0
            ? "Pick a voice, write your text, and generate audio."
            : "Voice catalog unavailable — check that ELEVENLABS_API_KEY is set."}
        </p>
      </div>

      <TtsForm voices={voices} initialBalance={creditBalance} />
    </div>
  );
}
