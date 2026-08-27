"use client";

import { useState, useRef } from "react";

const MAX_BYTES = 20 * 1024 * 1024;

export function SttForm({ initialBalance }: { initialBalance: number }) {
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [balance, setBalance] = useState(initialBalance);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setError(null);
    if (selected && selected.size > MAX_BYTES) {
      setError("That file is over the 20MB limit for this phase.");
      setFile(null);
      return;
    }
    setFile(selected);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;

    setPending(true);
    setError(null);
    setTranscript(null);
    setDownloadUrl(null);

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/stt", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    setPending(false);

    if (!response.ok) {
      setError(
        data.error === "insufficient_credits"
          ? "Not enough credits for a file this size."
          : data.error === "file_too_large"
            ? "That file is over the 20MB limit for this phase."
            : "Something went wrong transcribing that file.",
      );
      return;
    }

    setTranscript(data.transcript);
    setDownloadUrl(data.downloadUrl);
    setBalance((b) => b - data.creditsSpent);
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-5">
      <div className="flex items-center justify-between rounded-xl border border-card-border px-4 py-2.5 text-sm">
        <span className="text-fg-subtle">Credit balance</span>
        <span className="font-bold">{balance}</span>
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        Audio or video file
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,video/*"
          onChange={handleFileChange}
          className="rounded-[10px] border border-card-border bg-transparent px-3.5 py-2.5 outline-none focus:border-brand-red/50"
        />
        <span className="text-xs text-fg-subtle">
          Cost is based on the audio&apos;s length and is settled after
          transcription — any difference from the initial hold is refunded.
        </span>
      </label>

      {error && <p className="text-sm text-brand-red">{error}</p>}

      <button
        type="submit"
        disabled={pending || !file}
        className="self-start rounded-full btn-gradient px-5 py-2.5 text-sm font-bold disabled:opacity-50"
      >
        {pending ? "Transcribing..." : "Transcribe"}
      </button>

      {transcript && (
        <div className="card-surface flex flex-col gap-2 p-4">
          <textarea
            readOnly
            rows={10}
            value={transcript}
            className="rounded-[10px] border border-card-border bg-transparent px-3.5 py-2.5 text-sm outline-none"
          />
          {downloadUrl && (
            <a href={downloadUrl} download className="text-sm text-brand-blue-text">
              Download transcript (.txt)
            </a>
          )}
        </div>
      )}
    </form>
  );
}
