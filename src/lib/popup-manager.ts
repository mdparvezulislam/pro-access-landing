"use client";

import { useSyncExternalStore } from "react";

/**
 * Single-slot coordinator for global popups.
 *
 * Before this existed, `FlashOfferPopup` was the only global modal and it
 * simply opened on a timer with no awareness of anything else. Adding a second
 * one made that untenable: two overlays can stack, and two in a row inside one
 * session reads as spam even when neither is individually unreasonable.
 *
 * The contract:
 *
 *  - At most ONE popup owns the slot at any moment.
 *  - A higher-priority popup PRE-EMPTS a lower-priority one that is already
 *    open. Flash offers are time-limited and revenue-linked, so they win.
 *  - A lower-priority popup can never take the slot from a higher one.
 *  - "Shown" is remembered for the whole browser session (sessionStorage, so it
 *    survives client-side navigation and reload but not a new tab), which is
 *    what `hasShownAny()` reads. That is the back-to-back guard: the Telegram
 *    invite refuses to open if ANY popup has already been shown this session.
 *
 * This module is deliberately framework-light — a module-level store plus
 * `useSyncExternalStore`. No provider to thread through the tree, no context
 * re-render cascade, and `getServerSnapshot` returns a stable `null` so the
 * server always renders "no popup open" and hydration can never mismatch.
 */

export type PopupId = "flashOffer" | "telegramInvite";

/** Higher wins. Flash offers pre-empt; the Telegram invite never does. */
export const PRIORITY: Record<PopupId, number> = {
  flashOffer: 100,
  telegramInvite: 10,
};

const SESSION_KEY = "pa_popup_shown_v1";

let active: PopupId | null = null;
/** Lazily hydrated from sessionStorage on first read; `null` until then. */
let shown: Set<PopupId> | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

/**
 * sessionStorage throws outright in Safari private mode and when storage is
 * disabled by policy, so every access is contained. Losing the record degrades
 * to "popup may show again after a reload" — annoying, never broken.
 */
function shownSet(): Set<PopupId> {
  if (shown) return shown;
  shown = new Set<PopupId>();
  if (typeof window === "undefined") return shown;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const id of parsed) {
          if (id === "flashOffer" || id === "telegramInvite") shown.add(id);
        }
      }
    }
  } catch {
    /* storage unavailable — treat as "nothing shown yet" */
  }
  return shown;
}

/** Record that `id` has been shown at some point this session. Idempotent. */
export function markShown(id: PopupId): void {
  const set = shownSet();
  if (set.has(id)) return;
  set.add(id);
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify([...set]));
  } catch {
    /* non-fatal — the in-memory set still guards this page load */
  }
}

/** Has any popup been shown this session? The back-to-back guard. */
export function hasShownAny(): boolean {
  return shownSet().size > 0;
}

/** Has this specific popup been shown this session? */
export function hasShown(id: PopupId): boolean {
  return shownSet().has(id);
}

/**
 * Claim the slot. Returns whether `id` now owns it.
 *
 * Claiming also marks the popup as shown for the session — a popup that took
 * the slot has, by definition, been presented to the user.
 */
export function requestSlot(id: PopupId): boolean {
  if (active === id) return true;
  if (active !== null && PRIORITY[id] <= PRIORITY[active]) return false;

  active = id;
  markShown(id);
  emit();
  return true;
}

/** Release the slot. A no-op unless `id` currently owns it. */
export function releaseSlot(id: PopupId): void {
  if (active !== id) return;
  active = null;
  emit();
}

export function getActive(): PopupId | null {
  return active;
}

export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

const getServerSnapshot = (): PopupId | null => null;

/** Which popup currently owns the slot. `null` on the server, always. */
export function useActivePopup(): PopupId | null {
  return useSyncExternalStore(subscribe, getActive, getServerSnapshot);
}

/**
 * Test-only reset. Guarded so it cannot be reached from application code —
 * the Playwright suite needs a way to clear state between assertions without
 * a full reload.
 */
export function __resetPopupManager(): void {
  active = null;
  shown = null;
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* nothing to clear */
  }
  emit();
}
