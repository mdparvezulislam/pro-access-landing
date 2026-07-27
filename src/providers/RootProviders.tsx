"use client";

import dynamic from "next/dynamic";
import React, { ReactNode } from "react";
import { Toaster } from "sonner";

import BottomBar from "@/components/BottomBar";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import ReferralTrackerWrapper from "@/components/ReferralTrackerWrapper";
import AuthProvider from "./AuthProvider";
import QueryProvider from "./QueryProvider";

/**
 * Five widgets used to mount eagerly on every route. Three of them are not
 * needed for first paint and are now code-split:
 *
 *  - CommandPalette   — only ever opens on a keyboard shortcut.
 *  - FloatingElements — desktop-only decorative Telegram button, below the fold.
 *  - FlashOfferPopup  — deliberately delayed before it can appear at all.
 *
 * Two stay eager and must:
 *
 *  - ReferralTrackerWrapper — affiliate attribution reads ?ref= on first paint.
 *    Deferring it risks losing the parameter to a client-side navigation.
 *  - BottomBar — fixed mobile navigation, visible immediately; lazy-loading it
 *    would produce a visible pop and shift the safe-area padding.
 *
 * (`layout.tsx` also imported CommandPalette a second time and never rendered
 * it. That import is gone.)
 */

const CommandPalette = dynamic(
  () => import("@/components/CommandPalette").then((m) => m.CommandPalette),
  { ssr: false },
);

const FloatingElements = dynamic(
  () => import("@/components/FloatingElements").then((m) => m.FloatingElements),
  { ssr: false },
);

const FlashOfferPopup = dynamic(() => import("@/components/FlashOfferPopup"), {
  ssr: false,
});

/**
 * Never part of first paint by construction: it cannot appear for at least 12
 * seconds, and `ssr: false` keeps it out of the initial bundle entirely. Both
 * popups arbitrate through `@/lib/popup-manager` so they can never stack.
 */
const TelegramInvitePopup = dynamic(
  () => import("@/components/TelegramInvitePopup"),
  { ssr: false },
);

export default function RootProviders({
  children,
  settings,
}: {
  children: ReactNode;
  settings?: unknown;
}) {
  // `settings` is intentionally untyped here — it is the raw CMS document. The
  // popup validates the URL itself rather than trusting this read, so a
  // missing `site` or a garbage value degrades to rendering nothing.
  const site = ((settings ?? {}) as { site?: Record<string, unknown> }).site;

  return (
    <AuthProvider>
      <QueryProvider>
        <GoogleAnalytics ga_id={process.env.NEXT_PUBLIC_GA_ID || ""} />
        {children}
        <ReferralTrackerWrapper />
        <BottomBar />
        <CommandPalette />
        <FloatingElements data={settings} />
        <FlashOfferPopup />
        <TelegramInvitePopup telegramLink={site?.telegramLink} />
        <Toaster position="top-center" richColors />
      </QueryProvider>
    </AuthProvider>
  );
}
