import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-card-border bg-bg-soft">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-12 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2 md:col-span-1">
          <div className="flex items-center gap-2 text-lg font-extrabold">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-blue" />
            <span className="brand-wordmark">NoxTune</span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-fg-subtle">
            AI voices, transcripts, and stems — in one place.
          </p>
        </div>

        <div>
          <h5 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Product
          </h5>
          <ul className="mt-4 space-y-3 text-sm text-fg-muted">
            <li>
              <Link href="/dashboard/tts" className="hover:text-fg">
                Text to speech
              </Link>
            </li>
            <li>
              <Link href="/dashboard/stt" className="hover:text-fg">
                Speech to text
              </Link>
            </li>
            <li>
              <Link href="/dashboard/billing" className="hover:text-fg">
                Pricing
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h5 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Account
          </h5>
          <ul className="mt-4 space-y-3 text-sm text-fg-muted">
            <li>
              <Link href="/dashboard/settings" className="hover:text-fg">
                Settings
              </Link>
            </li>
            <li>
              <Link href="/dashboard/account" className="hover:text-fg">
                Account settings
              </Link>
            </li>
            <li>
              <Link href="/dashboard/billing" className="hover:text-fg">
                Billing
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h5 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">
            Support
          </h5>
          <ul className="mt-4 space-y-3 text-sm text-fg-muted">
            <li>
              <a href="mailto:support@noxtune.equinox.app" className="hover:text-fg">
                Contact support
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col-reverse items-center gap-3 border-t border-card-border px-6 py-5 text-xs text-fg-subtle sm:flex-row sm:justify-between">
        <span>
          © {new Date().getFullYear()} EquinoX. NoxTune is a product of EquinoX.
        </span>
      </div>
    </footer>
  );
}
