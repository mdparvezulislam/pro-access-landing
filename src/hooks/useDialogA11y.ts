"use client";

import { useEffect } from "react";
import type { RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * The four things every modal dialog owes a keyboard or screen-reader user:
 * focus moved in, focus trapped, Escape to close, and focus returned to
 * whatever was focused before it opened. Plus a body scroll lock that actually
 * works on iOS.
 *
 * `Header.tsx` grew its own copy of the first four when its mobile drawer was
 * fixed. This exists so the two popups do not become the third and fourth
 * copies. (Header is left alone deliberately — it works, and rewriting a
 * shipped focus trap to save nine lines is not a trade worth making.)
 *
 * ## Why the scroll lock is not just `overflow: hidden`
 *
 * `document.body.style.overflow = "hidden"` does not stop scrolling in iOS
 * Safari — the page scrolls behind the overlay and, worse, the browser
 * restores a different scroll position when the overlay closes. The only
 * technique that holds is pinning the body with `position: fixed` at a negative
 * top offset equal to the current scroll, then restoring the offset and
 * scrolling back on cleanup. That is what this does.
 *
 * Every focus call passes `preventScroll: true`: focusing an element inside a
 * pinned body otherwise makes the browser attempt a scroll correction, which
 * shows up as a one-frame jump.
 */
export function useDialogA11y(
  open: boolean,
  onClose: () => void,
  containerRef: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const scrollY = window.scrollY;

    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
    };

    // Compensate for the scrollbar the lock is about to remove, so the page
    // behind the scrim does not jump sideways.
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    const container = containerRef.current;
    const firstFocusable =
      container?.querySelector<HTMLElement>(FOCUSABLE) ?? container;
    firstFocusable?.focus?.({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !container) return;

      const nodes = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((node) => node.offsetParent !== null);
      if (nodes.length === 0) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);

      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      body.style.overflow = previous.overflow;
      body.style.paddingRight = previous.paddingRight;

      // Unpinning the body drops the page back to scroll 0; put it back.
      window.scrollTo(0, scrollY);

      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open, onClose, containerRef]);
}

export default useDialogA11y;
