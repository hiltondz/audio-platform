import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  elevenlabs,
  STT_MODEL_ID,
  STT_MAX_FILE_BYTES,
  sttCreditsForDuration,
  estimateSttCreditsFromBytes,
} from "@/lib/elevenlabs";

export const maxDuration = 60;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: "file_required" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "file_empty" }, { status: 400 });
  }
  if (file.size > STT_MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "file_too_large", maxBytes: STT_MAX_FILE_BYTES },
      { status: 400 },
    );
  }

  const filename = file instanceof File ? file.name : "upload";
  const contentType = file.type || "application/octet-stream";
  const buffer = Buffer.from(await file.arrayBuffer());

  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .insert({
      user_id: user.id,
      type: "stt",
      status: "processing",
      input_params: { filename, contentType, sizeBytes: file.size },
    })
    .select("id")
    .single();

  if (jobError || !job) {
    console.error("Failed to create STT job row", jobError);
    return NextResponse.json({ error: "job_create_failed" }, { status: 500 });
  }

  // Pre-charge a conservative estimate — see estimateSttCreditsFromBytes.
  const estimatedCredits = estimateSttCreditsFromBytes(file.size);

  const { error: spendError } = await supabase.rpc("spend_credits", {
    p_amount: estimatedCredits,
    p_reason: "stt_transcription",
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
    const result = await elevenlabs.speechToText.convert({
      modelId: STT_MODEL_ID,
      file: { data: buffer, filename, contentType },
    });

    const durationSeconds = result.audioDurationSecs ?? 30;
    const actualCredits = sttCreditsForDuration(durationSeconds);
    const refundDelta = estimatedCredits - actualCredits;

    if (refundDelta > 0) {
      await supabase.rpc("refund_credits", {
        p_amount: refundDelta,
        p_reason: "stt_true_up_refund",
        p_job_id: job.id,
      });
    }

    const storagePath = `${user.id}/${job.id}/transcript.txt`;
    const transcriptBuffer = Buffer.from(result.text, "utf-8");

    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(storagePath, transcriptBuffer, {
        contentType: "text/plain",
        upsert: true,
      });

    if (uploadError) throw uploadError;

    await supabase.from("media_assets").insert({
      job_id: job.id,
      user_id: user.id,
      kind: "output",
      storage_path: storagePath,
      mime_type: "text/plain",
      size_bytes: transcriptBuffer.byteLength,
    });

    const { data: signed } = await supabase.storage
      .from("media")
      .createSignedUrl(storagePath, 60 * 60);

    await supabase
      .from("jobs")
      .update({
        status: "completed",
        credits_spent: refundDelta > 0 ? actualCredits : estimatedCredits,
      })
      .eq("id", job.id);

    return NextResponse.json({
      jobId: job.id,
      transcript: result.text,
      languageCode: result.languageCode ?? null,
      downloadUrl: signed?.signedUrl ?? null,
      creditsSpent: refundDelta > 0 ? actualCredits : estimatedCredits,
    });
  } catch (error) {
    console.error("STT transcription failed", error);

    await supabase.rpc("refund_credits", {
      p_amount: estimatedCredits,
      p_reason: "stt_failed_refund",
      p_job_id: job.id,
    });

    await supabase
      .from("jobs")
      .update({
        status: "failed",
        error_message: error instanceof Error ? error.message : "unknown_error",
      })
      .eq("id", job.id);

    return NextResponse.json({ error: "transcription_failed" }, { status: 502 });
  }
}
