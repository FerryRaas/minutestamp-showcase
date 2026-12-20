"use client";

import type { CSSProperties } from "react";

import { useFinder } from "@/components/home/finder-context";
import { useLanguage } from "@/components/language";
import { formatLongDate } from "@/lib/day/header";
import type { GlideStepCopy } from "@/lib/home/prices";
import { price } from "@/lib/pricing/price";

/**
 * The steps of the glide, each a bar a step taller than the last, the chosen date's
 * step marked with that date.
 */
export function GlideSteps({ steps }: { steps: readonly GlideStepCopy[] }) {
  const { selection, today } = useFinder();
  const language = useLanguage();
  // Reckoned from the registry's today, as every price is.
  const current = selection === null || today === null ? null : price(selection.date, selection.minuteIndex, today).band;

  return (
    <ol className="glide">
      {steps.map((step, index) => (
        <li
          key={step.band}
          className="glide__step"
          data-current={step.band === current ? "" : undefined}
          // Each step's bar stands a step taller than the one before it.
          style={{ "--step": index } as CSSProperties}
        >
          <div className="glide__bar">
            <span className="tabular" dir="ltr">
              {step.amount}
            </span>
            {step.band === current && selection !== null && <span className="glide__here">{formatLongDate(selection.date, language)}</span>}
          </div>
          <span className="glide__name">{step.name}</span>
          <span className="glide__when">{step.when}</span>
        </li>
      ))}
    </ol>
  );
}
