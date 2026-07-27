"use client";

import React from "react";

import { Reveal } from "./Reveal";

/**
 * Section shell. Enforces the single vertical-rhythm token, the shared gutter,
 * and the `aria-labelledby` landmark wiring so every section is navigable by
 * screen-reader landmark list rather than being an anonymous <div> soup.
 */

export interface SectionProps {
  id: string;
  /** Wired to aria-labelledby. Omit only for genuinely decorative sections. */
  titleId?: string;
  wide?: boolean;
  className?: string;
  children: React.ReactNode;
  lang?: string;
}

export function Section({
  id,
  titleId,
  wide = false,
  className = "",
  lang,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      lang={lang}
      aria-labelledby={titleId}
      className={`py-(--section-y) ${className}`}
    >
      <div className={`shell ${wide ? "shell-wide" : ""}`}>{children}</div>
    </section>
  );
}

export interface SectionHeaderProps {
  titleId: string;
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  align?: "left" | "center";
  level?: 2 | 3;
  lang?: string;
}

export function SectionHeader({
  titleId,
  eyebrow,
  title,
  description,
  align = "left",
  level = 2,
  lang,
}: SectionHeaderProps) {
  const Heading = `h${level}` as "h2" | "h3";

  return (
    <Reveal
      className={`mb-10 flex max-w-[54ch] flex-col gap-4 sm:mb-14 ${
        align === "center" ? "mx-auto text-center" : ""
      }`}
    >
      {eyebrow ? (
        <span
          lang={lang}
          className="text-2xs font-semibold tracking-[0.18em] text-accent uppercase"
        >
          {eyebrow}
        </span>
      ) : null}

      <Heading
        id={titleId}
        lang={lang}
        className="text-3xl font-bold tracking-tight text-ink-50 text-balance"
      >
        {title}
      </Heading>

      {description ? (
        <p lang={lang} className="text-base text-ink-200">
          {description}
        </p>
      ) : null}
    </Reveal>
  );
}

export default Section;
