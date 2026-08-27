"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { ThemeToggle } from "./theme-toggle";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/tts", label: "Text to speech" },
  { href: "/dashboard/stt", label: "Speech to text" },
  { href: "/dashboard/billing", label: "Billing" },
  { href: "/dashboard/settings", label: "Settings" },
];

function initialsFor(email: string, displayName: string | null) {
  const source = displayName?.trim() || email;
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  const initials = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "");
  return initials.join("") || "?";
}

export function SiteHeader({
  email,
  displayName,
  creditBalance,
}: {
  email: string;
  displayName: string | null;
  creditBalance: number;
}) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-card-border bg-bg/80 px-6 py-4 backdrop-blur-md">
      <div className="flex items-center gap-8">
        <Link href="/dashboard" className="flex items-center gap-2 text-lg font-extrabold">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-blue shadow-[0_0_10px_rgba(47,111,235,0.65)]" />
          <span className="brand-wordmark">NoxTune</span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative text-sm font-medium transition-colors ${
                  active ? "text-fg" : "text-fg-muted hover:text-fg"
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute -bottom-[17px] left-0 right-0 h-0.5 rounded-full btn-gradient" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/billing"
          className="flex items-center gap-2 rounded-full border border-card-border-hi bg-card py-1.5 pl-3.5 pr-1.5 text-sm font-semibold shadow-[var(--shadow-card)]"
        >
          <span className="text-brand-blue-light">⚡</span>
          {creditBalance}
          <span
            aria-hidden
            className="flex h-5 w-5 items-center justify-center rounded-full btn-gradient text-xs font-extrabold"
          >
            +
          </span>
        </Link>

        <ThemeToggle />

        <Link
          href="/dashboard/account"
          title="Account settings"
          className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ backgroundImage: "linear-gradient(135deg, #FF1E1E, #FF6B6B)" }}
        >
          {initialsFor(email, displayName)}
        </Link>

        <form action={logout}>
          <button
            type="submit"
            className="hidden text-sm font-medium text-fg-muted transition-colors hover:text-fg sm:inline"
          >
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}
