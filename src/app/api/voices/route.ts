import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { elevenlabs } from "@/lib/elevenlabs";

// Re-fetch the voice catalog from ElevenLabs at most once an hour —
// it doesn't change often and this keeps us from hammering their API.
export const revalidate = 3600;

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  try {
    const { voices } = await elevenlabs.voices.getAll();

    const list = voices.map((voice) => ({
      id: voice.voiceId,
      name: voice.name ?? voice.voiceId,
      previewUrl: voice.previewUrl ?? null,
      category: voice.category ?? null,
    }));

    return NextResponse.json({ voices: list });
  } catch (error) {
    console.error("Failed to fetch ElevenLabs voices", error);
    return NextResponse.json(
      { error: "voice_catalog_unavailable" },
      { status: 502 },
    );
  }
}
