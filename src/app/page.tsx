import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-bg px-6">
      <main className="flex w-full max-w-2xl flex-col items-center gap-6 py-32 text-center">
        <div className="flex items-center gap-2 text-2xl font-extrabold">
          <span className="h-3 w-3 rounded-full bg-brand-blue shadow-[0_0_12px_rgba(47,111,235,0.65)]" />
          <span className="brand-wordmark">NoxTune</span>
        </div>
        <span className="rounded-full border border-brand-blue-light/30 bg-brand-blue-light/10 px-3 py-1 text-xs font-bold text-brand-blue-text">
          Early build
        </span>
        <h1 className="text-4xl font-extrabold tracking-tight text-fg">
          AI voices, transcripts, and stems — in one place.
        </h1>
        <p className="max-w-md text-lg text-fg-muted">
          Text-to-speech, speech-to-text, media conversion, and vocal
          separation, with usage tracked to your account.
        </p>
        <div className="flex gap-3">
          <Link href="/signup" className="rounded-full btn-gradient px-5 py-3 text-sm font-bold">
            Create an account
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-card-border-hi px-5 py-3 text-sm font-semibold text-fg transition-colors hover:bg-card"
          >
            Log in
          </Link>
        </div>
      </main>
    </div>
  );
}
