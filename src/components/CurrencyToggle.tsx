"use client";

import React from "react";

import { useCurrencyStore } from "@/store/useCurrencyStore";

/**
 * Currency switch.
 *
 * The previous version read `window.innerWidth` *during render* to position an
 * animated pill — impure, and wrong on the server. It also printed a hardcoded
 * "1 USDT = 125 BDT" caption that ignored the store's actual `usdtRate`.
 *
 * This is now two real buttons in a group: no measurement, no animation
 * runtime, correct semantics for assistive tech.
 */
export const CurrencyToggle = () => {
  const currentCurrency = useCurrencyStore((s) => s.currentCurrency);
  const setCurrency = useCurrencyStore((s) => s.setCurrency);

  return (
    <div
      role="group"
      aria-label="Currency"
      className="flex items-center rounded-md border border-(--hairline) p-0.5"
    >
      {(["BDT", "USDT"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setCurrency(code)}
          aria-pressed={currentCurrency === code}
          className={`rounded-sm px-2.5 py-1.5 text-xs font-semibold transition-colors duration-(--dur-fast) ${
            currentCurrency === code
              ? "bg-accent text-ink-950"
              : "text-ink-400 hover:text-ink-50"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
};

export default CurrencyToggle;
