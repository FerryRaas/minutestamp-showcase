"use client";

import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { useId, useState, useSyncExternalStore, type FormEvent } from "react";

import { useLanguage } from "@/components/language";
import { fill } from "@/lib/i18n/copy";
import { PRIVACY_FORM } from "@/lib/i18n/copy/legal";
import { DETAILS_LIMIT, parsePrivacyRequest, type PrivacyRequestResult } from "@/lib/privacy/request";

// The privacy page's request form. An entry page
// links here with `?entry=` to name its entry. The form checks what it can before sending;
// without scripts it posts itself, and the route sends it back with `?request=sent`. Since
// M7.22 the page's language travels with the request, as a claim's does, so the route
// answers in it and sends a form posted without scripts back to the page it came from.

type Field = Extract<PrivacyRequestResult, { ok: false }>["field"];
type FieldError = { readonly field: Field | "form"; readonly message: string };

const noSubscription = () => () => {};

/**
 * What is typed reads in its own direction, a link left to right on an Arabic page; an empty
 * field keeps the page's, where its placeholder and caret belong, which `auto` would not.
 */
const typed = (value: string) => (value === "" ? undefined : "auto");
function useQueryValue(name: string): string {
  return useSyncExternalStore(
    noSubscription,
    () => new URLSearchParams(window.location.search).get(name) ?? "",
    () => "",
  );
}

/** `reviewPeriod` is within how long a request is acted on, as the page says it: `2 days`. */
export function PrivacyRequestForm({ reviewPeriod }: { reviewPeriod: string }) {
  const language = useLanguage();
  const words = PRIVACY_FORM[language];
  const id = useId();
  const named = useQueryValue("entry");
  const outcome = useQueryValue("request");

  const [kind, setKind] = useState<"name" | "other">("name");
  // Untouched, the entry field shows the entry the page was opened for.
  const [entry, setEntry] = useState<string | null>(null);
  const [relation, setRelation] = useState<"" | "mine" | "someone-else">("");
  const [details, setDetails] = useState("");
  const [reply, setReply] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<FieldError | null>(null);

  const shownEntry = entry ?? named;
  const sent = status === "sent" || (status === "idle" && outcome === "sent");
  const withoutScripts = outcome === "invalid" ? words.failed.incomplete : outcome === "busy" ? words.failed.busy : null;
  const shownError = error ?? (status === "idle" && withoutScripts !== null ? { field: "form" as const, message: withoutScripts } : null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = { kind, entry: shownEntry, relation, details, reply, website: trap };
    const checked = parsePrivacyRequest(fields, language);
    if (!checked.ok) {
      setError({ field: checked.field, message: checked.message });
      document.getElementById(`${id}-${checked.field}`)?.focus();
      return;
    }
    setError(null);
    setStatus("sending");
    try {
      const response = await fetch("/api/privacy-requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...fields, site_language: language }),
      });
      if (response.ok) {
        setStatus("sent");
        return;
      }
      const body = (await response.json().catch(() => null)) as { field?: Field; message?: string } | null;
      setError({ field: body?.field ?? "form", message: body?.message ?? words.failed.unsent });
    } catch {
      setError({ field: "form", message: words.failed.offline });
    }
    setStatus("idle");
  }

  if (sent) {
    return (
      <div className="request-sent" role="status">
        <Check aria-hidden="true" size={18} strokeWidth={1.75} />
        <div>
          <p className="request-sent__title">{words.sent.title}</p>
          <p>{fill(words.sent.text, { days: reviewPeriod })}</p>
        </div>
      </div>
    );
  }

  const describedBy = (field: Field) => (shownError?.field === field ? `${id}-error` : undefined);
  const invalid = (field: Field) => shownError?.field === field || undefined;

  return (
    <form className="request-form" action="/api/privacy-requests" method="post" noValidate onSubmit={onSubmit}>
      <input type="hidden" name="site_language" value={language} />
      <fieldset className="choice">
        <legend className="field__label">{words.about}</legend>
        <label className="choice__option">
          <input type="radio" name="kind" value="name" checked={kind === "name"} onChange={() => setKind("name")} />
          {words.kinds.name}
        </label>
        <label className="choice__option">
          <input type="radio" name="kind" value="other" checked={kind === "other"} onChange={() => setKind("other")} />
          {words.kinds.other}
        </label>
      </fieldset>

      <div className="field">
        <label htmlFor={`${id}-entry`} className="field__label">
          {kind === "other" ? words.entryOptional : words.entry}
        </label>
        <input
          id={`${id}-entry`}
          name="entry"
          className="field__input"
          value={shownEntry}
          placeholder={words.entryPlaceholder}
          autoComplete="off"
          dir={typed(shownEntry)}
          aria-invalid={invalid("entry")}
          aria-describedby={describedBy("entry")}
          onChange={(event) => setEntry(event.target.value)}
        />
      </div>

      {kind === "name" && (
        <fieldset className="choice" id={`${id}-relation`} tabIndex={-1} aria-describedby={describedBy("relation")}>
          <legend className="field__label">{words.relation}</legend>
          <label className="choice__option">
            <input type="radio" name="relation" value="mine" checked={relation === "mine"} onChange={() => setRelation("mine")} />
            {words.relations.mine}
          </label>
          <label className="choice__option">
            <input
              type="radio"
              name="relation"
              value="someone-else"
              checked={relation === "someone-else"}
              onChange={() => setRelation("someone-else")}
            />
            {words.relations.someoneElse}
          </label>
        </fieldset>
      )}

      <div className="field">
        <label htmlFor={`${id}-details`} className="field__label">
          {kind === "name" ? words.detailsName : words.detailsOther}
        </label>
        <textarea
          id={`${id}-details`}
          name="details"
          className="field__input field__input--area"
          rows={4}
          maxLength={DETAILS_LIMIT}
          value={details}
          dir={typed(details)}
          aria-invalid={invalid("details")}
          aria-describedby={describedBy("details")}
          onChange={(event) => setDetails(event.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor={`${id}-reply`} className="field__label">
          {words.reply}
        </label>
        <input
          id={`${id}-reply`}
          name="reply"
          type="email"
          className="field__input"
          value={reply}
          autoComplete="email"
          dir="ltr"
          aria-invalid={invalid("reply")}
          aria-describedby={describedBy("reply")}
          onChange={(event) => setReply(event.target.value)}
        />
        <p className="field__hint">{words.replyHint}</p>
      </div>

      {/* A field no person sees or fills; bots that fill every field give themselves away. */}
      <div className="request-form__trap" aria-hidden="true">
        <label htmlFor={`${id}-website`}>{words.trap}</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
      </div>

      {shownError !== null && (
        <p id={`${id}-error`} className="request-form__error" role="alert">
          <CircleAlert aria-hidden="true" size={15} strokeWidth={1.75} />
          {shownError.message}
        </p>
      )}

      <button type="submit" className="btn-primary request-form__send" disabled={status === "sending"}>
        {status === "sending" ? words.sending : words.send}
        <ArrowRight aria-hidden="true" size={16} strokeWidth={1.75} />
      </button>
    </form>
  );
}
