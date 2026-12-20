import type { SiteLanguage } from "@/lib/i18n/languages";
import { priceReasonParts, statusLabel } from "@/lib/minute/copy";
import { entryPath, formatNotation } from "@/lib/notation";
import { price } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";
import type { CellStatus } from "@/lib/registry/types";

export type PopoverAction = { readonly kind: "claim" } | { readonly kind: "view"; readonly href: string };

export type MinutePopoverCopy = {
  readonly notation: string;
  readonly statusLabel: string;
  readonly displayName: string | null;
  /** A claimed minute whose registrant chose not to show their name. */
  readonly nameWithheld: boolean;
  readonly action: PopoverAction | null;
  /** An available minute's price and the reason for it, in the entry page's words. */
  readonly price: { readonly amount: string; readonly reason: string } | null;
  /** The minute's own page, which the popover's copy-link button copies. */
  readonly path: string;
};

/**
 * The compact popover of a grid cell. A pending minute is held by a
 * checkout: it cannot be claimed and has no entry yet, so it offers neither, and names no
 * price. Only an available minute is priced, from the resolver with `today` passed in.
 */
export function minutePopover({
  date,
  minuteIndex,
  status,
  displayName,
  nameWithheld = false,
  today,
  language = "en",
}: {
  date: CalendarDate;
  minuteIndex: number;
  status: CellStatus;
  displayName: string | null;
  nameWithheld?: boolean;
  today: CalendarDate;
  language?: SiteLanguage;
}): MinutePopoverCopy {
  const path = entryPath(date, minuteIndex);
  const action: PopoverAction | null =
    status === "available"
      ? { kind: "claim" }
      : status === "claimed"
        ? { kind: "view", href: path }
        : null;

  return {
    notation: formatNotation(date, minuteIndex),
    statusLabel: statusLabel(status, language),
    displayName: status === "claimed" ? displayName : null,
    nameWithheld: status === "claimed" && nameWithheld,
    action,
    price: status === "available" ? priceReasonParts(price(date, minuteIndex, today), language) : null,
    path,
  };
}
