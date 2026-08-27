import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  elevenlabs,
  TTS_MODEL_ID,
  TTS_OUTPUT_FORMAT,
  TTS_MAX_CHARACTERS,
  ttsCreditsForText,
} from "@/lib/elevenlabs";

export const maxDuration = 60;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

async function streamToBuffer(stream: ReadableStream<Uint8Array>) {
  const response = new Response(stream);
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const voiceId = typeof body?.voiceId === "string" ? body.voiceId : "";
  const speed = clamp(Number(body?.speed) || 1, 0.7, 1.2);
  const style = clamp(Number(body?.style) || 0, 0, 1);

  if (!text) {
    return NextResponse.json({ error: "text_required" }, { status: 400 });
  }
  if (text.length > TTS_MAX_CHARACTERS) {
    return NextResponse.json(
      { error: "text_too_long", maxCharacters: TTS_MAX_CHARACTERS },
      { status: 400 },
    );
  }
  if (!voiceId) {
    return NextResponse.json({ error: "voice_required" }, { status: 400 });
  }

  const credits = ttsCreditsForText(text);

  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .insert({
      user_id: user.id,
      type: "tts",
      status: "processing",
      input_params: { text, voiceId, speed, style },
    })
    .select("id")
    .single();

  if (jobError || !job) {
    console.error("Failed to create TTS job row", jobError);
    return NextResponse.json({ error: "job_create_failed" }, { status: 500 });
  }

  const { error: spendError } = await supabase.rpc("spend_credits", {
    p_amount: credits,
    p_reason: "tts_generation",
    p_job_id: job.id,
  });

  if (spendError) {
    const insufficient = spendError.message.includes("insufficient_credits");
    await supabase
      .from("jobs")
      .update({
        status: "failed",
        error_message: insufficient ? "insufficient_credits" : spendError.message,
      })
      .eq("id", job.id);

    return NextResponse.json(
      { error: insufficient ? "insufficient_credits" : "spend_failed" },
      { status: insufficient ? 402 : 500 },
    );
  }

  try {
    const audioStream = await elevenlabs.textToSpeech.convert(voiceId, {
      text,
      modelId: TTS_MODEL_ID,
      outputFormat: TTS_OUTPUT_FORMAT,
      voiceSettings: { speed, style },
    });

    const audioBuffer = await streamToBuffer(audioStream);
    const storagePath = `${user.id}/${job.id}/output.mp3`;

    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(storagePath, audioBuffer, {
        contentType: "audio/mpeg",
        upsert: true,
      });

    if (uploadError) throw uploadError;

    await supabase.from("media_assets").insert({
      job_id: job.id,
      user_id: user.id,
      kind: "output",
      storage_path: storagePath,
      mime_type: "audio/mpeg",
      size_bytes: audioBuffer.byteLength,
    });

    const { data: signed } = await supabase.storage
      .from("media")
      .createSignedUrl(storagePath, 60 * 60);

    await supabase
      .from("jobs")
      .update({ status: "completed", credits_spent: credits })
      .eq("id", job.id);

    return NextResponse.json({
      jobId: job.id,
      downloadUrl: signed?.signedUrl ?? null,
      creditsSpent: credits,
    });
  } catch (error) {
    console.error("TTS generation failed", error);

    await supabase.rpc("refund_credits", {
      p_amount: credits,
      p_reason: "tts_failed_refund",
      p_job_id: job.id,
    });

    await supabase
      .from("jobs")
      .update({
        status: "failed",
        error_message: error instanceof Error ? error.message : "unknown_error",
      })
      .eq("id", job.id);

    return NextResponse.json({ error: "generation_failed" }, { status: 502 });
  }
}
