import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SUBSCRIPTION_PLANS } from "@/lib/stripe-plans";

type JobRow = {
  id: number;
  type: "tts" | "stt" | "convert" | "separate";
  status: "queued" | "processing" | "completed" | "failed";
  credits_spent: number | null;
  input_params: Record<string, unknown> | null;
  created_at: string;
};

const JOB_LABEL: Record<JobRow["type"], string> = {
  tts: "Text to speech",
  stt: "Speech to text",
  convert: "Media conversion",
  separate: "Vocal separation",
};

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [{ data: ledgerRows }, { data: recentJobs }, { data: monthJobs }, { data: subscription }] =
    await Promise.all([
      supabase.from("credits_ledger").select("amount").eq("user_id", user.id),
      supabase
        .from("jobs")
        .select("id, type, status, credits_spent, input_params, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("jobs")
        .select("type, status")
        .eq("user_id", user.id)
        .eq("status", "completed")
        .gte("created_at", startOfMonth.toISOString()),
      supabase
        .from("subscriptions")
        .select("plan")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle(),
    ]);

  const creditBalance = (ledgerRows ?? []).reduce((sum, row) => sum + row.amount, 0);
  const jobs = (recentJobs ?? []) as JobRow[];
  const ttsThisMonth = (monthJobs ?? []).filter((j) => j.type === "tts").length;
  const sttThisMonth = (monthJobs ?? []).filter((j) => j.type === "stt").length;
  const activePlan = subscription
    ? SUBSCRIPTION_PLANS.find((p) => p.id === subscription.plan)
    : null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-brand-blue-light/30 bg-brand-blue-light/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-blue-text">
            ● Early build
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">Welcome back{user.email ? "" : ""}</h1>
          <p className="mt-1 max-w-lg text-fg-muted">{user.email}</p>
        </div>
        <Link
          href="/dashboard/tts"
          className="inline-flex items-center gap-2 rounded-full btn-gradient px-5 py-3 text-sm font-bold"
        >
          ✨ New generation
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Credit balance" value={creditBalance} icon="⚡" />
        <StatCard label="TTS generations" value={ttsThisMonth} detail="This month" icon="🎙" />
        <StatCard label="Transcripts" value={sttThisMonth} detail="This month" icon="📝" />
        <StatCard
          label="Current plan"
          value={activePlan ? activePlan.name : "Free"}
          detail={activePlan ? undefined : "No active subscription"}
          icon="💎"
        />
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-8">
          <section>
            <SectionTitle title="Quick actions" subtitle="Jump back into your most-used tools" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ActionCard
                href="/dashboard/tts"
                icon="🎙"
                title="Text to speech"
                description="Turn a script into a realistic, natural-sounding voice — pick a voice, tune the pace, and export in seconds."
                cta="Generate a voice"
              />
              <ActionCard
                href="/dashboard/stt"
                icon="📝"
                title="Speech to text"
                description="Upload audio or video and get a clean transcript back — great for meetings, podcasts, and interviews."
                cta="Upload a file"
              />
            </div>
          </section>

          <section>
            <SectionTitle title="Sponsored" subtitle="Reserved ad placement" />
            <div className="relative flex flex-col items-start gap-3 rounded-2xl border border-dashed border-card-border-hi bg-card/40 p-6 sm:flex-row sm:items-center sm:justify-between">
              <span className="absolute right-4 top-4 rounded-md border border-card-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-fg-subtle">
                Advertisement
              </span>
              <div>
                <h4 className="text-sm font-bold text-fg-muted">This space is reserved</h4>
                <p className="mt-1 max-w-md text-xs text-fg-subtle">
                  Ad placement isn&apos;t wired up to a network yet — this is where it will
                  render once that&apos;s in place.
                </p>
              </div>
            </div>
          </section>

          <section>
            <SectionTitle title="Recent activity" subtitle="Your last few generations and transcripts" />
            {jobs.length === 0 ? (
              <div className="card-surface p-8 text-center text-sm text-fg-subtle">
                Nothing yet — generate a voice or transcribe a file and it&apos;ll show up here.
              </div>
            ) : (
              <div className="card-surface divide-y divide-card-border overflow-hidden">
                {jobs.map((job) => (
                  <div key={job.id} className="flex items-center gap-3.5 px-5 py-3.5">
                    <span
                      className={`flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] border text-sm ${
                        job.type === "tts"
                          ? "border-brand-red/25 bg-brand-red/10 text-brand-red"
                          : "border-brand-blue/25 bg-brand-blue/10 text-brand-blue-light"
                      }`}
                    >
                      {job.type === "tts" ? "🎙" : job.type === "stt" ? "📝" : "🎧"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{JOB_LABEL[job.type]}</div>
                      <div className="mt-0.5 text-xs text-fg-subtle">{timeAgo(job.created_at)}</div>
                    </div>
                    {job.credits_spent != null && (
                      <span className="text-xs font-semibold text-fg-muted">
                        −{job.credits_spent} credits
                      </span>
                    )}
                    <StatusPill status={job.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <div className="card-surface p-5">
            <div className="flex items-baseline justify-between">
              <span className="bg-gradient-to-r from-brand-blue-light to-brand-blue bg-clip-text text-[15px] font-bold text-transparent">
                {activePlan ? activePlan.name : "Free plan"}
              </span>
              {activePlan && <span className="text-xs text-fg-subtle">{activePlan.displayPrice}</span>}
            </div>
            <p className="mt-1 text-xs text-fg-subtle">
              {activePlan
                ? `${activePlan.monthlyCredits} credits every month`
                : "Buy credits or subscribe for a monthly allowance"}
            </p>
            <Link href="/dashboard/billing" className="mt-3 inline-block text-xs font-bold text-brand-blue-text">
              {activePlan ? "Manage subscription →" : "See plans →"}
            </Link>
          </div>

          <div className="rounded-2xl border border-dashed border-card-border-hi bg-card/40 p-6 text-center">
            <div className="text-[10px] uppercase tracking-wide text-fg-subtle">Ad space · 300×250</div>
            <p className="mt-2 text-xs text-fg-subtle">Reserved placement for sponsored content.</p>
          </div>

          <div className="rounded-2xl border border-dashed border-card-border p-6 text-sm text-fg-subtle">
            Media conversion and vocal separation land in a later phase, once the background
            worker is in place.
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon: string;
}) {
  return (
    <div className="card-surface p-4">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-fg-subtle">
        {label}
        <span className="flex h-[26px] w-[26px] items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue-text">
          {icon}
        </span>
      </div>
      <div className="mt-2 text-2xl font-extrabold tracking-tight">{value}</div>
      {detail && <div className="mt-1.5 text-xs font-semibold text-brand-blue-text">{detail}</div>}
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-3.5">
      <h2 className="text-[17px] font-bold">{title}</h2>
      <p className="mt-0.5 text-xs text-fg-subtle">{subtitle}</p>
    </div>
  );
}

function ActionCard({
  href,
  icon,
  title,
  description,
  cta,
}: {
  href: string;
  icon: string;
  title: string;
  description: string;
  cta: string;
}) {
  return (
    <Link href={href} className="card-surface flex flex-col gap-3 p-6 transition-transform hover:-translate-y-0.5">
      <span className="flex h-[42px] w-[42px] items-center justify-center rounded-xl btn-gradient text-lg">
        {icon}
      </span>
      <div>
        <h3 className="text-[17px] font-bold">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{description}</p>
      </div>
      <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold">
        {cta}
        <span className="bg-gradient-to-r from-brand-blue-light to-brand-blue bg-clip-text text-transparent">
          →
        </span>
      </span>
    </Link>
  );
}

function StatusPill({ status }: { status: JobRow["status"] }) {
  const styles: Record<JobRow["status"], string> = {
    completed: "border-brand-blue/30 bg-brand-blue/10 text-brand-blue-text",
    processing: "border-card-border-hi bg-card text-fg-muted",
    queued: "border-card-border-hi bg-card text-fg-muted",
    failed: "border-brand-red/30 bg-brand-red/10 text-brand-red",
  };
  const label: Record<JobRow["status"], string> = {
    completed: "Done",
    processing: "Processing",
    queued: "Queued",
    failed: "Failed",
  };
  return (
    <span className={`ml-1 flex-none rounded-full border px-2.5 py-1 text-[11px] font-bold ${styles[status]}`}>
      {label[status]}
    </span>
  );
}
