"use client";

import { useState } from "react";

type Voice = {
  id: string;
  name: string;
  previewUrl: string | null;
};

const MAX_CHARACTERS = 5000;

function estimatedCredits(text: string) {
  return Math.max(1, Math.ceil(text.length / 50));
}

export function TtsForm({
  voices,
  initialBalance,
}: {
  voices: Voice[];
  initialBalance: number;
}) {
  const [text, setText] = useState("");
  const [voiceId, setVoiceId] = useState(voices[0]?.id ?? "");
  const [speed, setSpeed] = useState(1);
  const [style, setStyle] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [balance, setBalance] = useState(initialBalance);

  const cost = estimatedCredits(text);
  const overBudget = cost > balance;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setDownloadUrl(null);

    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId, speed, style }),
    });

    const data = await response.json();
    setPending(false);

    if (!response.ok) {
      setError(
        data.error === "insufficient_credits"
          ? "Not enough credits for this."
          : "Something went wrong generating the audio.",
      );
      return;
    }

    setDownloadUrl(data.downloadUrl);
    setBalance((b) => b - data.creditsSpent);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-2xl">
      <div className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-2 text-sm dark:border-zinc-800">
        <span className="text-zinc-500">Credit balance</span>
        <span className="font-medium text-zinc-900 dark:text-zinc-50">
          {balance}
        </span>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Text
        <textarea
          required
          maxLength={MAX_CHARACTERS}
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste what you want spoken aloud..."
          className="rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <span className="text-xs text-zinc-500">
          {text.length}/{MAX_CHARACTERS} characters — estimated cost:{" "}
          {cost} credit{cost === 1 ? "" : "s"}
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Voice
        <select
          value={voiceId}
          onChange={(e) => setVoiceId(e.target.value)}
          className="rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
        >
          {voices.map((voice) => (
            <option key={voice.id} value={voice.id}>
              {voice.name}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Speed ({speed.toFixed(2)}x)
          <input
            type="range"
            min={0.7}
            max={1.2}
            step={0.05}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Style ({style.toFixed(2)})
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={style}
            onChange={(e) => setStyle(Number(e.target.value))}
          />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending || !text || !voiceId || overBudget}
        className="self-start rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
      >
        {pending
          ? "Generating..."
          : overBudget
            ? "Not enough credits"
            : "Generate audio"}
      </button>

      {downloadUrl && (
        <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <audio controls src={downloadUrl} className="w-full" />
          <a
            href={downloadUrl}
            download
            className="text-sm text-zinc-600 underline dark:text-zinc-400"
          >
            Download MP3
          </a>
        </div>
      )}
    </form>
  );
}
