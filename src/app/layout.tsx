import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { profile } from "@/profile";
import { resolvedTheme } from "@/theme";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: `${profile.displayName} — Decision Services`,
  description: profile.tagline,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const theme = resolvedTheme();
  // Your palette and fonts become CSS variables here; globals.css maps them
  // into Tailwind utilities. One theme file, zero CSS edits.
  const themeVars = {
    "--paper": theme.paper,
    "--surface": theme.surface,
    "--ink": theme.ink,
    "--muted": theme.muted,
    "--line": theme.line,
    "--accent": theme.accent,
    "--accent-ink": theme.accentInk,
    "--heading-font": theme.headingFont,
    "--body-font": theme.bodyFont,
  } as CSSProperties;

  return (
    <html lang="en" className={fontVariables} style={themeVars}>
      <body className="flex min-h-screen flex-col">
        <header className="bg-accent text-accent-ink">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
            <Link href="/" className="font-heading text-base font-bold tracking-tight">
              {profile.displayName}
            </Link>
            <nav className="flex gap-8 text-sm font-medium tracking-wide uppercase">
              <Link href="/" className="opacity-80 transition hover:opacity-100">
                Home
              </Link>
              <Link href="/about" className="opacity-80 transition hover:opacity-100">
                About
              </Link>
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-4xl px-6 py-10 text-sm text-muted">
            <p>
              {profile.displayName} · a portfolio of decision services ·{" "}
              <span className="text-accent">Good Decisions at Any Scale</span>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
