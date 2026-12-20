"use client";

import { ArrowLeft, ArrowRight, Check, CircleAlert, Eye, EyeOff, Gift, Loader2, Plus, ShieldCheck, Tag } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useState, type FormEvent } from "react";

import { CertificatePreview } from "@/components/claim/certificate-preview";
import { LocalLink, useLanguage } from "@/components/language";
import type { CertificateLanguage } from "@/lib/certificate/languages";
import { claimDisclosures, claimReview, holdLine, whatYouReceive } from "@/lib/claims/copy";
import { DISPLAY_NAME_LIMIT, GIFT_FROM_LIMIT, MESSAGE_LIMIT, parseClaimInput, type ClaimField } from "@/lib/claims/input";
import { fill, ltr } from "@/lib/i18n/copy";
import { ANNIVERSARY } from "@/lib/i18n/copy/anniversary";
import { CLAIM } from "@/lib/i18n/copy/claim";
import { ENTRY } from "@/lib/i18n/copy/entry";
import { priceReasonParts } from "@/lib/minute/copy";
import { entryPath } from "@/lib/notation";
import { defaultPricingConfig } from "@/lib/pricing/config";
import { minuteIndexToClock } from "@/lib/pricing/minute";
import { price } from "@/lib/pricing/price";
import type { CalendarDate } from "@/lib/pricing/types";

// Steps 2 and 3 of the claim flow: Personalize, then Review, with no
// account asked for. The price shown is the resolver's, from the registry's today passed in
// by the server, and it is locked only when the claim is taken, which is the moment this
// sends the buyer to pay (invariant 4). The rules a name must keep are the server's own
// (lib/claims/input.ts), so the two can never disagree. In the page's language,
// which the claim carries to its checkout and its receipt.

export type ClaimOccasion = { readonly id: string; readonly name: string; readonly coin: string | null; readonly isDefault: boolean };
export type ClaimLanguage = { readonly id: CertificateLanguage; readonly name: string; readonly native: string };

/** How many of the catalogue's occasions stand beside Classic before the rest are asked for. */
const AT_HAND = 6;

/**
 * What was typed for a minute taken before it was paid, carried to the nearest free one
 * (2026-10-02, the owner's review) in this tab alone, and read back once. A convenience: a
 * browser that keeps nothing starts the form empty.
 */
const CARRIED_DRAFT_KEY = "minutestamp:claim-draft";

function carryDraft(draft: Draft): void {
  try {
    sessionStorage.setItem(CARRIED_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage refused: the next form starts empty.
  }
}

/**
 * The draft carried here, its fields checked; null when none was, and on the server, which
 * has no storage. Read while the form is first drawn, which after the button is in the
 * browser; it is cleared once the form is up (see the effect below).
 */
function carriedDraft(languages: readonly CertificateLanguage[]): Partial<Draft> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CARRIED_DRAFT_KEY);
    if (raw === null) return null;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    const text = (value: unknown) => (typeof value === "string" ? value : undefined);
    const flag = (value: unknown) => (typeof value === "boolean" ? value : undefined);
    const language = languages.find((known) => known === saved.language);
    const carried: Partial<Draft> = {
      displayName: text(saved.displayName),
      message: text(saved.message),
      namePublic: flag(saved.namePublic),
      messagePublic: flag(saved.messagePublic),
      anniversary: flag(saved.anniversary),
      occasion: saved.occasion === null ? null : text(saved.occasion),
      language,
      isGift: flag(saved.isGift),
      giftFrom: text(saved.giftFrom),
    };
    return Object.fromEntries(Object.entries(carried).filter(([, value]) => value !== undefined)) as Partial<Draft>;
  } catch {
    return null;
  }
}

type Draft = {
  readonly displayName: string;
  readonly message: string;
  readonly namePublic: boolean;
  /** The line is shown with the name; only offered once the name is shown. */
  readonly messagePublic: boolean;
  /** A short note each year on the date, asked for on the Review step. */
  readonly anniversary: boolean;
  readonly occasion: string | null;
  readonly language: CertificateLanguage;
  /** A gift, and who it is from, for the card that comes with it. */
  readonly isGift: boolean;
  readonly giftFrom: string;
};

export function ClaimSkeleton() {
  return <div className="claim-skeleton" aria-hidden="true" />;
}

export function ClaimFlow({
  date,
  minuteIndex,
  today,
  notation,
  longDate,
  occasions,
  languages,
  defaultLanguage,
}: {
  date: CalendarDate;
  minuteIndex: number;
  /** The registry's today, so the price here is the one the server would quote. */
  today: CalendarDate;
  notation: string;
  longDate: string;
  occasions: readonly ClaimOccasion[];
  languages: readonly ClaimLanguage[];
  /** The certificate's language unless the buyer chooses another: Arabic from an Arabic page. */
  defaultLanguage: CertificateLanguage;
}) {
  const id = useId();
  const siteLanguage = useLanguage();
  const words = CLAIM[siteLanguage];
  const entryWords = ENTRY[siteLanguage];
  const [draft, setDraft] = useState<Draft>(() => ({
    displayName: "",
    message: "",
    namePublic: false,
    messagePublic: false,
    anniversary: false,
    occasion: occasions.find((occasion) => occasion.isDefault)?.id ?? null,
    language: defaultLanguage,
    isGift: false,
    giftFrom: "",
    ...carriedDraft(languages.map((language) => language.id)),
  }));
  const [stage, setStage] = useState<"personalize" | "review">("personalize");
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState<{ field: ClaimField | null; message: string } | null>(null);
  const [going, setGoing] = useState(false);
  /** The minute was taken before it was paid: with the nearest still free, when one is. */
  const [taken, setTaken] = useState<{ readonly nearest: number | null } | null>(null);

  // A draft carried from a minute taken a moment ago fills the form once (see carryDraft).
  useEffect(() => {
    try {
      sessionStorage.removeItem(CARRIED_DRAFT_KEY);
    } catch {
      // Nothing was kept.
    }
  }, []);

  const body = {
    date,
    minute_index: minuteIndex,
    display_name: draft.displayName,
    message: draft.message,
    name_public: draft.namePublic,
    message_public: draft.namePublic && draft.messagePublic,
    anniversary: draft.anniversary,
    occasion: draft.occasion,
    certificate_language: draft.language,
    is_gift: draft.isGift,
    gift_from: draft.giftFrom,
    site_language: siteLanguage,
  };
  const parsed = parseClaimInput(body, today);
  const quote = price(date, minuteIndex, today);
  const chosen = occasions.find((occasion) => occasion.id === draft.occasion) ?? null;

  // Personal occasions come first from the server (since 2026-10-02), then the date's own,
  // so the few at hand are what most minutes are claimed for; the rest of the catalogue
  // waits behind one press.
  const classic = { id: null, name: words.form.classic, coin: null, isDefault: false } as const;
  const near = occasions.slice(0, AT_HAND);
  const rest = occasions.slice(AT_HAND).filter((occasion) => occasion.id !== draft.occasion);
  const promoted = occasions.slice(AT_HAND).find((occasion) => occasion.id === draft.occasion);
  const atHand = [classic, ...near, ...(promoted === undefined ? [] : [promoted])];

  function toReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!parsed.ok) {
      setError({ field: parsed.field, message: parsed.message });
      return;
    }
    setError(null);
    setStage("review");
  }

  async function goToPay() {
    if (!parsed.ok || going) return;
    setGoing(true);
    setError(null);
    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.status === 201) {
        const { checkout_url: checkoutUrl } = (await response.json()) as { checkout_url: string };
        window.location.assign(checkoutUrl);
        return;
      }
      if (response.status === 409) {
        const refusal = (await response.json().catch(() => ({}))) as { nearest?: unknown };
        setTaken({ nearest: typeof refusal.nearest === "number" ? refusal.nearest : null });
        return;
      }
      const failure = (await response.json().catch(() => ({}))) as { error?: string; field?: ClaimField };
      setError({ field: failure.field ?? null, message: failure.error ?? words.failed.generic });
    } catch {
      setError({ field: null, message: words.failed.unreachable });
    } finally {
      setGoing(false);
    }
  }

  if (taken !== null) {
    const nearest = taken.nearest === null ? null : minuteIndexToClock(taken.nearest);
    return (
      <section className="claim-taken" aria-live="polite">
        <h1 className="claim__title">{words.taken.title}</h1>
        <p className="claim__lede">{fill(words.taken.text, { minute: notation.split(" · ").slice(0, 2).join(" · ") })}</p>
        <div className="claim__actions">
          {nearest !== null && (
            <LocalLink href={`/claim/${date}/${nearest}`} className="btn-primary" onClick={() => carryDraft(draft)}>
              {fill(words.taken.nearest, { time: siteLanguage === "ar" ? ltr(nearest) : nearest })}
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
            </LocalLink>
          )}
          <LocalLink href={`/day/${date}`} className={nearest === null ? "btn-primary" : "btn-secondary"}>
            {fill(words.taken.another, { date: longDate })}
            {nearest === null && <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />}
          </LocalLink>
          <LocalLink href={entryPath(date, minuteIndex)} className="btn-secondary">
            {words.taken.entry}
          </LocalLink>
        </div>
      </section>
    );
  }

  const review = parsed.ok ? claimReview({ claim: parsed.claim, quote, occasionTitle: chosen?.name ?? null, language: siteLanguage, today }) : null;

  return (
    <div className="claim">
      <header className="claim__head">
        <LocalLink href={entryPath(date, minuteIndex)} className="link-arrow claim__back">
          <ArrowLeft aria-hidden="true" size={15} strokeWidth={1.75} />
          <span className="tabular">{notation}</span>
        </LocalLink>
        <h1 className="claim__title">{stage === "personalize" ? words.steps.personalizeTitle : words.steps.reviewTitle}</h1>
        <ol className="claim__steps" aria-label={words.steps.label}>
          <li aria-current={stage === "personalize" ? "step" : undefined}>{words.steps.personalize}</li>
          <li aria-current={stage === "review" ? "step" : undefined}>{words.steps.review}</li>
          <li>{words.steps.pay}</li>
        </ol>
      </header>

      {stage === "personalize" ? (
        <form className="claim__form" onSubmit={toReview} noValidate>
          <div className="field">
            <label htmlFor={`${id}-name`} className="field__label">
              {draft.isGift ? words.form.giftName : words.form.name}
            </label>
            <input
              id={`${id}-name`}
              className="field__input"
              value={draft.displayName}
              maxLength={DISPLAY_NAME_LIMIT}
              autoComplete="off"
              // A name is written in whichever direction its letters go.
              dir="auto"
              aria-invalid={error?.field === "display_name" || undefined}
              onChange={(event) => setDraft({ ...draft, displayName: event.target.value })}
            />
            <p className="field__hint">{fill(words.form.nameHint, { left: DISPLAY_NAME_LIMIT - draft.displayName.length })}</p>
          </div>

          <div className="field">
            <label htmlFor={`${id}-message`} className="field__label">
              {words.form.message}
            </label>
            <input
              id={`${id}-message`}
              className="field__input"
              value={draft.message}
              maxLength={MESSAGE_LIMIT}
              autoComplete="off"
              dir="auto"
              aria-invalid={error?.field === "message" || undefined}
              onChange={(event) => setDraft({ ...draft, message: event.target.value })}
            />
            <p className="field__hint">{fill(words.form.messageHint, { left: MESSAGE_LIMIT - draft.message.length })}</p>
          </div>

          {/* Nothing of a name is public unless this is chosen. */}
          <label className="claim__choice">
            <input
              type="checkbox"
              checked={draft.namePublic}
              onChange={(event) => setDraft({ ...draft, namePublic: event.target.checked, messagePublic: event.target.checked && draft.messagePublic })}
            />
            <span>
              <b>{words.form.show}</b>
              <span className="claim__choice-note">
                {draft.namePublic ? (
                  <>
                    <Eye aria-hidden="true" size={14} strokeWidth={1.75} /> {words.form.shownNote}
                  </>
                ) : (
                  <>
                    <EyeOff aria-hidden="true" size={14} strokeWidth={1.75} /> {words.form.hiddenNote}
                  </>
                )}
              </span>
            </span>
          </label>

          {/* The line is its own choice, offered only once the name is shown; the certificate carries it either way. */}
          {draft.namePublic && draft.message.trim().length > 0 && (
            <label className="claim__choice">
              <input
                type="checkbox"
                checked={draft.messagePublic}
                onChange={(event) => setDraft({ ...draft, messagePublic: event.target.checked })}
              />
              <span>
                <b>{words.form.showMessage}</b>
                <span className="claim__choice-note">{words.form.showMessageNote}</span>
              </span>
            </label>
          )}

          {/* A gift brings a card for the person it is for, to print or send. */}
          <div className="claim__gift">
            <label className="claim__choice">
              <input type="checkbox" checked={draft.isGift} onChange={(event) => setDraft({ ...draft, isGift: event.target.checked })} />
              <span>
                <b>{words.form.gift}</b>
                <span className="claim__choice-note">
                  <Gift aria-hidden="true" size={14} strokeWidth={1.75} /> {words.form.giftNote}
                </span>
              </span>
            </label>
            {draft.isGift && (
              <div className="field claim__gift-from">
                <label htmlFor={`${id}-from`} className="field__label">
                  {words.form.from}
                </label>
                <input
                  id={`${id}-from`}
                  className="field__input"
                  value={draft.giftFrom}
                  maxLength={GIFT_FROM_LIMIT}
                  autoComplete="off"
                  dir="auto"
                  placeholder={words.form.fromPlaceholder}
                  aria-invalid={error?.field === "gift_from" || undefined}
                  onChange={(event) => setDraft({ ...draft, giftFrom: event.target.value })}
                />
                <p className="field__hint">{fill(words.form.fromHint, { left: GIFT_FROM_LIMIT - draft.giftFrom.length })}</p>
              </div>
            )}
          </div>

          <fieldset className="claim__group">
            <legend className="field__label">{words.form.certificate}</legend>
            <div className="claim__occasions">
              {atHand.map((occasion) => (
                <label key={occasion.id ?? "classic"} className="claim__occasion" data-chosen={draft.occasion === occasion.id ? "" : undefined}>
                  <input
                    type="radio"
                    name={`${id}-occasion`}
                    checked={draft.occasion === occasion.id}
                    onChange={() => setDraft({ ...draft, occasion: occasion.id })}
                  />
                  {occasion.coin !== null && <Image src={occasion.coin} alt="" width={20} height={20} unoptimized />}
                  {occasion.name}
                  {occasion.isDefault && <span className="claim__occasion-note">{words.form.forDate}</span>}
                </label>
              ))}
              {/* The rest of the catalogue is a long list; it waits until it is asked for. */}
              {rest.length > 0 && !showAll && (
                <button type="button" className="claim__occasion claim__more" onClick={() => setShowAll(true)}>
                  <Plus aria-hidden="true" size={14} strokeWidth={1.75} />
                  {fill(words.form.more, { count: rest.length })}
                </button>
              )}
              {showAll &&
                rest.map((occasion) => (
                  <label key={occasion.id} className="claim__occasion" data-chosen={draft.occasion === occasion.id ? "" : undefined}>
                    <input
                      type="radio"
                      name={`${id}-occasion`}
                      checked={draft.occasion === occasion.id}
                      onChange={() => setDraft({ ...draft, occasion: occasion.id })}
                    />
                    {occasion.coin !== null && <Image src={occasion.coin} alt="" width={20} height={20} unoptimized />}
                    {occasion.name}
                  </label>
                ))}
            </div>
          </fieldset>

          <fieldset className="claim__group">
            <legend className="field__label">{words.form.language}</legend>
            <div className="claim__languages">
              {languages.map((language) => (
                <label key={language.id} className="claim__occasion" data-chosen={draft.language === language.id ? "" : undefined}>
                  <input
                    type="radio"
                    name={`${id}-language`}
                    checked={draft.language === language.id}
                    onChange={() => setDraft({ ...draft, language: language.id })}
                  />
                  {language.name}
                  {/* A language named in its own words, where the page's are not already its. */}
                  {language.native !== language.name && (
                    <span className="claim__occasion-note" lang={language.id}>
                      {language.native}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>

          {error !== null && (
            <p className="claim__error" role="alert">
              <CircleAlert aria-hidden="true" size={15} strokeWidth={1.75} />
              {error.message}
            </p>
          )}

          {/* Pinned to the foot of a phone's screen, with the price, so neither is out of sight. */}
          <div className="claim__bar">
            <b className="claim__bar-price tabular">{priceReasonParts(quote, siteLanguage).amount}</b>
            <button type="submit" className="btn-primary claim__go">
              {words.form.go}
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
            </button>
          </div>
        </form>
      ) : (
        review !== null && (
          <div className="claim__review">
            {/* Their own certificate, before they pay. */}
            <CertificatePreview request={body} notation={review.notation} name={review.name.value} />
            <dl className="claim__facts">
              <div>
                <dt>{words.review.minute}</dt>
                <dd className="tabular">{review.notation}</dd>
              </div>
              <div>
                <dt>{words.review.name}</dt>
                <dd>
                  <span dir="auto">{review.name.value}</span>
                  <span className="claim__note">{review.name.note}</span>
                </dd>
              </div>
              {review.message !== null && (
                <div>
                  <dt>{words.review.line}</dt>
                  <dd>
                    <span dir="auto">{review.message}</span>
                    <span className="claim__note">{review.messageNote}</span>
                  </dd>
                </div>
              )}
              <div>
                <dt>{words.review.certificate}</dt>
                <dd>
                  {review.occasion ?? words.form.classic} · {review.language}
                </dd>
              </div>
              {review.gift !== null && (
                <div>
                  <dt>{words.review.gift}</dt>
                  <dd>{review.gift}</dd>
                </div>
              )}
            </dl>

            <div className="claim__price">
              <p className="claim__amount">
                <Tag aria-hidden="true" size={18} strokeWidth={1.75} />
                <b className="tabular">{review.price.amount}</b>
                <span>{review.price.reason}</span>
              </p>
              <LocalLink href="/about#prices" className="link-arrow claim__why">
                {entryWords.price.why}
                <ArrowRight aria-hidden="true" size={14} strokeWidth={1.75} />
              </LocalLink>
              <p className="claim__note">{words.review.tax}</p>
              {review.nextStep !== null && <p className="claim__note">{review.nextStep}</p>}
              <p className="claim__note">{holdLine(defaultPricingConfig, siteLanguage)}</p>
            </div>

            <ul className="claim__receives">
              {whatYouReceive({ isGift: draft.isGift, language: siteLanguage }).map((line) => (
                <li key={line}>
                  <Check aria-hidden="true" size={15} strokeWidth={1.75} />
                  {line}
                </li>
              ))}
            </ul>

            {/* A yearly note, only if asked for here; the private page turns it off. */}
            <label className="claim__choice">
              <input type="checkbox" checked={draft.anniversary} onChange={(event) => setDraft({ ...draft, anniversary: event.target.checked })} />
              <span>
                <b>{ANNIVERSARY[siteLanguage].ask.label}</b>
                <span className="claim__choice-note">{ANNIVERSARY[siteLanguage].ask.note}</span>
              </span>
            </label>

            <ul className="claim__disclosures" aria-label={words.review.disclosuresLabel}>
              {claimDisclosures(siteLanguage).map((line) => (
                <li key={line}>
                  <ShieldCheck aria-hidden="true" size={15} strokeWidth={1.75} />
                  {line}
                </li>
              ))}
            </ul>

            {error !== null && (
              <p className="claim__error" role="alert">
                <CircleAlert aria-hidden="true" size={15} strokeWidth={1.75} />
                {error.message}
              </p>
            )}

            <div className="claim__actions claim__bar">
              <button type="button" className="btn-secondary" onClick={() => setStage("personalize")} disabled={going}>
                <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.75} />
                {words.review.change}
              </button>
              <button type="button" className="btn-primary claim__go" onClick={goToPay} disabled={going}>
                {going ? <Loader2 aria-hidden="true" size={16} strokeWidth={1.75} className="claim__spin" /> : null}
                {going ? words.review.holding : fill(words.review.pay, { price: review.price.amount })}
                {going ? null : <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />}
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
