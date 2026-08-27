import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 dark:bg-zinc-950">
      <main className="flex w-full max-w-2xl flex-col items-center gap-6 py-32 text-center">
        <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-zinc-900">
          Early build
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          AI voices, transcripts, and stems — in one place.
        </h1>
        <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
          Text-to-speech, speech-to-text, media conversion, and vocal
          separation, with usage tracked to your account.
        </p>
        <div className="flex gap-3">
          <Link
            href="/signup"
            className="rounded-full bg-zinc-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Create an account
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-zinc-300 px-5 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
          >
            Log in
          </Link>
        </div>
      </main>
    </div>
  );
}
