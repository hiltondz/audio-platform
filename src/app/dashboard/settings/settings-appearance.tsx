"use client";

import { useTheme } from "@/components/theme-provider";

export function SettingsAppearance() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="card-surface p-7">
      <h3 className="text-base font-bold">Theme</h3>
      <p className="mt-1 mb-5 text-sm text-fg-subtle">
        Choose how NoxTune looks. This is saved on this device.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ThemeSwatch
          label="Dark"
          selected={theme === "dark"}
          onClick={() => setTheme("dark")}
          preview={
            <div className="flex h-[110px] flex-col justify-end gap-1.5 bg-[#0a0a0e] p-3.5">
              <div className="h-2 w-3/5 rounded bg-gradient-to-r from-brand-red to-brand-red-light" />
              <div className="h-1.5 w-3/5 rounded bg-white/15" />
              <div className="h-1.5 w-2/5 rounded bg-white/15" />
            </div>
          }
        />
        <ThemeSwatch
          label="Light"
          selected={theme === "light"}
          onClick={() => setTheme("light")}
          preview={
            <div className="flex h-[110px] flex-col justify-end gap-1.5 bg-[#f3f4f8] p-3.5">
              <div className="h-2 w-3/5 rounded bg-gradient-to-r from-brand-red to-brand-red-light" />
              <div className="h-1.5 w-3/5 rounded bg-black/10" />
              <div className="h-1.5 w-2/5 rounded bg-black/10" />
            </div>
          }
        />
      </div>
    </div>
  );
}

function ThemeSwatch({
  label,
  selected,
  onClick,
  preview,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  preview: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`overflow-hidden rounded-2xl border-2 text-left transition-colors ${
        selected ? "border-transparent" : "border-card-border"
      }`}
      style={
        selected
          ? {
              backgroundImage:
                "linear-gradient(var(--card), var(--card)) padding-box, linear-gradient(90deg, #FF1E1E, #FF6B6B) border-box",
              border: "2px solid transparent",
            }
          : undefined
      }
    >
      {preview}
      <div className="flex items-center justify-between px-4 py-3 text-sm font-semibold">
        {label}
        <span
          className={`h-4 w-4 rounded-full border-2 ${
            selected ? "border-transparent bg-gradient-to-r from-brand-red to-brand-red-light" : "border-card-border-hi"
          }`}
        />
      </div>
    </button>
  );
}
