"use client";

import { trackCustom } from "@/utils/facebookPixel";

/**
 * One guarded entry point for custom analytics events.
 *
 * `GoogleAnalytics.tsx` only injects the gtag bootstrap — it exports no event
 * helper, so call sites would otherwise have to reach for `window.gtag`
 * directly and re-implement the guard each time. Both destinations are
 * optional at runtime:
 *
 *  - gtag is absent whenever `NEXT_PUBLIC_GA_ID` is unset, because
 *    `GoogleAnalytics` returns null and never injects the script.
 *  - fbq is absent unless `initPixel()` has run. NOTE: as of this change
 *    `initPixel` has no call site anywhere in the repo, so the Pixel is never
 *    initialised and every fbq call is a no-op. That is a pre-existing gap,
 *    not something introduced here — but it means Pixel events will not arrive
 *    until someone wires `initPixel` up.
 *
 * Ad blockers remove both at any time, so nothing here may throw or the UI
 * action that triggered the event dies with it.
 */
export function trackEvent(
  name: string,
  params: Record<string, string | number | boolean> = {},
): void {
  if (typeof window === "undefined") return;

  try {
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void })
      .gtag;
    if (typeof gtag === "function") gtag("event", name, params);
  } catch {
    /* analytics must never break the interaction that fired it */
  }

  try {
    trackCustom(name, params);
  } catch {
    /* as above */
  }
}

export default trackEvent;
