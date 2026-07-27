"use client";

import { ChevronDown } from "lucide-react";
import React, { useId, useRef, useState } from "react";

/**
 * Accordion following the WAI-ARIA Authoring Practices disclosure pattern.
 *
 * Behaviour choice: MULTIPLE panels may be open at once. Auto-collapsing a
 * panel the user did not touch is a surprise, and these answers are long enough
 * in Bengali that comparing two at once is a real use case.
 *
 * What the previous FAQ was missing: `aria-expanded`, `aria-controls`, the
 * heading wrapper, the `region` role, and arrow-key navigation. The animation
 * uses the grid `0fr → 1fr` technique so height is never measured in JS and
 * there is no layout thrash — and it degrades to an instant open under
 * `prefers-reduced-motion`.
 */

export interface AccordionItemData {
  id: string;
  question: string;
  answer: string;
  /** Language of this item's content, for correct announcement and leading. */
  lang?: string;
}

export interface AccordionProps {
  items: AccordionItemData[];
  /** Heading level for each question. Must not skip levels on the page. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

export function Accordion({
  items,
  headingLevel = 3,
  className = "",
}: AccordionProps) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const baseId = useId();
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const buttons = buttonsRef.current.filter(Boolean) as HTMLButtonElement[];
    if (buttons.length === 0) return;

    let target: number | null = null;
    if (e.key === "ArrowDown") target = (index + 1) % buttons.length;
    else if (e.key === "ArrowUp")
      target = (index - 1 + buttons.length) % buttons.length;
    else if (e.key === "Home") target = 0;
    else if (e.key === "End") target = buttons.length - 1;

    if (target !== null) {
      e.preventDefault();
      buttons[target]?.focus();
    }
  };

  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";

  return (
    <div className={className}>
      {items.map((item, i) => {
        const isOpen = open.has(item.id);
        const btnId = `${baseId}-btn-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div
            key={item.id}
            className="border-b border-(--hairline) last:border-b-0"
          >
            <Heading className="m-0">
              <button
                ref={(el) => {
                  buttonsRef.current[i] = el;
                }}
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
                lang={item.lang}
                className="tap group flex w-full items-center justify-between gap-4 px-1 py-5 text-left text-base font-semibold text-ink-50 transition-colors hover:text-accent sm:text-lg"
              >
                <span className="flex-1">{item.question}</span>
                <span
                  aria-hidden="true"
                  className={`grid size-8 shrink-0 place-items-center rounded-full border border-(--hairline) text-ink-400 transition-[transform,color,border-color] duration-(--dur-base) ease-(--ease-out) group-hover:text-accent ${
                    isOpen ? "rotate-180 border-accent/40 text-accent" : ""
                  }`}
                >
                  <ChevronDown className="size-4" />
                </span>
              </button>
            </Heading>

            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              hidden={!isOpen}
              className="grid transition-[grid-template-rows] duration-(--dur-base) ease-(--ease-out)"
              style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <p
                  lang={item.lang}
                  className="max-w-[68ch] px-1 pb-6 text-sm text-ink-200 sm:text-base"
                >
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default Accordion;
