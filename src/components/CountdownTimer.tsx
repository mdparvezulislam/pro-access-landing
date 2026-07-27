"use client";

import React, { useSyncExternalStore } from "react";

/**
 * Countdown.
 *
 * Three problems in the previous version:
 *
 *  1. It returned `null` until mounted, so the timer popped in after hydration
 *     and shifted everything below it. Space is now always reserved and the
 *     server renders real digits.
 *  2. It called `Date.now()` during render, which cannot agree between server
 *     and client. The clock is now read through `useSyncExternalStore`: the
 *     server snapshot is the timestamp captured with the page data, the client
 *     snapshot is the wall clock rounded to the second (stable within a tick,
 *     so React's Object.is comparison terminates).
 *  3. Nothing clamped the result, so a stale `endDate` could render negative
 *     values. `calcTimeLeft` floors at zero.
 *
 * It also animated every digit with framer-motion; that is gone.
 */

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const ZERO: TimeLeft = { days: 0, hours: 0, minutes: 0, seconds: 0 };

function calcTimeLeft(endDate: string | Date, nowMs: number): TimeLeft {
  const end = new Date(endDate).getTime();
  if (!Number.isFinite(end) || !nowMs) return ZERO;
  const diff = end - nowMs;
  if (diff <= 0) return ZERO;
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}

/** Rounded to the second so repeated calls inside one tick are identical. */
const getClientClock = () => Math.floor(Date.now() / 1000) * 1000;

export interface CountdownTimerProps {
  endDate: string | Date;
  /** Server render timestamp, from the page's data fetch. Prevents mismatch. */
  now?: number;
  compact?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  labels?: { days: string; hours: string; minutes: string; seconds: string };
  expiredLabel?: string;
}

const SIZES = {
  sm: { box: "min-w-11 px-2 py-1.5", num: "text-base", lab: "text-[9px]" },
  md: { box: "min-w-14 px-2.5 py-2", num: "text-xl", lab: "text-[10px]" },
  lg: { box: "min-w-16 px-3 py-2.5", num: "text-2xl", lab: "text-[10px]" },
} as const;

export default function CountdownTimer({
  endDate,
  now,
  compact,
  size = "md",
  className = "",
  labels,
  expiredLabel = "Offer ended",
}: CountdownTimerProps) {
  const serverClock = React.useCallback(() => now ?? 0, [now]);
  const clock = useSyncExternalStore(subscribe, getClientClock, serverClock);

  const timeLeft = calcTimeLeft(endDate, clock);
  const expired =
    clock > 0 &&
    timeLeft.days === 0 &&
    timeLeft.hours === 0 &&
    timeLeft.minutes === 0 &&
    timeLeft.seconds === 0;

  const s = SIZES[size];

  if (expired) {
    return (
      <p
        className={`text-xs font-semibold tracking-wide text-ink-400 uppercase ${className}`}
      >
        {expiredLabel}
      </p>
    );
  }

  const units = [
    { key: "d", label: labels?.days ?? "Days", value: timeLeft.days },
    { key: "h", label: labels?.hours ?? "Hrs", value: timeLeft.hours },
    { key: "m", label: labels?.minutes ?? "Min", value: timeLeft.minutes },
    { key: "s", label: labels?.seconds ?? "Sec", value: timeLeft.seconds },
  ];

  return (
    <div
      className={`flex items-center gap-1.5 ${className}`}
      role="timer"
      aria-live="off"
    >
      {units.map((unit) => (
        <div
          key={unit.key}
          className={`flex flex-col items-center rounded-md border border-(--hairline) bg-ink-900 ${s.box}`}
        >
          <span className={`tnum font-bold text-ink-50 ${s.num}`}>
            {unit.value.toString().padStart(2, "0")}
          </span>
          <span
            className={`font-semibold tracking-wide text-ink-400 uppercase ${s.lab}`}
          >
            {compact ? unit.label.charAt(0) : unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
