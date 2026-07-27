"use client";

import React, { useEffect, useRef } from "react";

/**
 * Scroll reveal without framer-motion.
 *
 * The previous implementation attached a framer-motion `whileInView` to roughly
 * forty elements, which meant shipping and running an animation runtime for
 * what is a one-shot opacity/transform transition. This uses ONE shared
 * IntersectionObserver for every instance on the page and lets CSS do the work
 * (see `.reveal` in globals.css).
 *
 * Under `prefers-reduced-motion: reduce` the CSS forces the visible state, so
 * content is never hidden from users who opt out of motion — including if
 * JavaScript never runs.
 */

type ObserverEntryHandler = () => void;

let observer: IntersectionObserver | null = null;
const handlers = new WeakMap<Element, ObserverEntryHandler>();

function getObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") return null;
  if (observer) return observer;

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        handlers.get(entry.target)?.();
        observer?.unobserve(entry.target);
        handlers.delete(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
  );

  return observer;
}

export interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  /** Stagger in ms. Keep under ~240 total; longer reads as sluggish. */
  delay?: number;
  as?: "div" | "li" | "section" | "article";
  children: React.ReactNode;
}

export function Reveal({
  delay = 0,
  as: Tag = "div",
  className = "",
  style,
  children,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = getObserver();
    if (!io) {
      // No IntersectionObserver (very old browsers): show immediately rather
      // than leaving the content invisible.
      el.classList.add("is-visible");
      return;
    }

    handlers.set(el, () => el.classList.add("is-visible"));
    io.observe(el);

    return () => {
      io.unobserve(el);
      handlers.delete(el);
    };
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`reveal ${className}`}
      style={{ ...style, ["--reveal-delay" as string]: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default Reveal;
