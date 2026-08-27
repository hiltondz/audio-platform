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
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 max-w-2xl">
      <div className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-2 text-sm dark:border-zinc-800">
        <span className="text-zinc-500">Credit balance</span>
        <span className="font-medium text-zinc-900 dark:text-zinc-50">
          {balance}
        </span>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Audio or video file
        <input
          ref={inputRef}
          type="file"
          accept="audio/*,video/*"
          onChange={handleFileChange}
          className="rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
        />
        <span className="text-xs text-zinc-500">
          Cost is based on the audio&apos;s length and is settled after
          transcription — any difference from the initial hold is refunded.
        </span>
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending || !file}
        className="self-start rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
      >
        {pending ? "Transcribing..." : "Transcribe"}
      </button>

      {transcript && (
        <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <textarea
            readOnly
            rows={10}
            value={transcript}
            className="rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
          {downloadUrl && (
            <a
              href={downloadUrl}
              download
              className="text-sm text-zinc-600 underline dark:text-zinc-400"
            >
              Download transcript (.txt)
            </a>
          )}
        </div>
      )}
    </form>
  );
}
