// Email, behind an interface (the payment provider sits behind one too),
// so the service can change without touching what sends. Resend first: the owner's
// notice of a privacy request; receipts arrive with M3. The key lives only in the server's
// configuration (`RESEND_API_KEY`), never in the code, a page, or a log.

export type Mail = {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  /** Where an answer to this mail should go, when it is someone else's. */
  readonly replyTo?: string | null;
  /**
   * `rtl` for a mail written in Arabic. Plain text has no direction of its own, so
   * such a mail also goes as HTML: the same words, set right to left.
   */
  readonly direction?: "ltr" | "rtl";
};

const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** The plain text as HTML set right to left, its lines kept, nothing else added. */
export function rightToLeftHtml(text: string): string {
  return `<div dir="rtl" style="white-space:pre-wrap;text-align:right;font-family:system-ui,sans-serif;line-height:1.6">${escapeHtml(text)}</div>`;
}

export interface Mailer {
  send(mail: Mail): Promise<void>;
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";

/**
 * The sender Resend allows before a domain is verified. In that test mode it delivers only to
 * the address the Resend account was opened with, which is all the owner's notice needs.
 */
export const RESEND_TEST_SENDER = "MinuteStamp <onboarding@resend.dev>";

type Fetch = (url: string | URL | Request, init?: RequestInit) => Promise<Response>;

export function createResendMailer({ apiKey, from, fetch = globalThis.fetch }: { apiKey: string; from: string; fetch?: Fetch }): Mailer {
  return {
    async send(mail) {
      const response = await fetch(RESEND_ENDPOINT, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          from,
          to: [mail.to],
          subject: mail.subject,
          text: mail.text,
          ...(mail.direction === "rtl" ? { html: rightToLeftHtml(mail.text) } : {}),
          ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        }),
      });
      if (!response.ok) throw new Error(`Resend refused the mail with status ${response.status}`);
    },
  };
}

/** The configured mailer, or null where no key is set, as in tests and until the owner adds one. */
export function mailerFromEnv(env: Readonly<Record<string, string | undefined>> = process.env): Mailer | null {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return null;
  return createResendMailer({ apiKey, from: env.MAIL_FROM || RESEND_TEST_SENDER });
}
