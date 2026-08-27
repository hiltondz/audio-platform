import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

/**
 * Server-only ElevenLabs client. Never import this in a Client Component —
 * the API key must never reach the browser.
 */
export const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

/** The Scribe model used for transcription. */
export const STT_MODEL_ID = "scribe_v1" as const;

/** Default multilingual model used for speech generation. */
export const TTS_MODEL_ID = "eleven_multilingual_v2" as const;

export const TTS_OUTPUT_FORMAT = "mp3_44100_128" as const;

/**
 * Credit pricing. Kept in one place so it's easy to tune against actual
 * ElevenLabs costs once real usage data comes in — these are starting
 * numbers, not a promise of exact margin.
 *
 * TTS: 1 credit per 50 characters of input text (rounded up, minimum 1).
 * STT: 1 credit per 30 seconds of audio (rounded up, minimum 1) — charged
 * AFTER transcription, based on the duration ElevenLabs reports back,
 * since we don't know a file's duration before sending it.
 */
export function ttsCreditsForText(text: string): number {
  return Math.max(1, Math.ceil(text.length / 50));
}

export function sttCreditsForDuration(durationSeconds: number): number {
  return Math.max(1, Math.ceil(durationSeconds / 30));
}

/**
 * We don't know a file's duration before sending it to ElevenLabs, so we
 * pre-charge a conservative (deliberately pessimistic) estimate up front,
 * then true up with a refund once the real duration comes back. Assuming
 * a low 32kbps bitrate means the estimate is almost always longer than
 * the actual audio — so the true-up is a refund, which can't fail, never
 * an extra charge, which could. Overcharge-then-refund, never the reverse.
 */
export function estimateSttCreditsFromBytes(sizeBytes: number): number {
  const assumedBytesPerSecond = (32 * 1024) / 8; // 32kbps
  const estimatedSeconds = sizeBytes / assumedBytesPerSecond;
  return sttCreditsForDuration(estimatedSeconds);
}

/** Rough upper bound so a single TTS request can't blow past what a
 * Vercel serverless function can comfortably complete in one call. */
export const TTS_MAX_CHARACTERS = 5000;

/** Files bigger than this are rejected — routing large uploads through a
 * serverless function's request body isn't reliable. Bigger files are a
 * Phase 4 (worker + direct-to-storage upload) problem. */
export const STT_MAX_FILE_BYTES = 20 * 1024 * 1024; // 20MB
