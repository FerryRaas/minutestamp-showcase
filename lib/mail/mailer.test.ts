import { describe, expect, it } from "vitest";

import { createResendMailer, mailerFromEnv, RESEND_TEST_SENDER } from "@/lib/mail/mailer";

// Email sits behind an interface, as payments do, so the service can change.
describe("the mailer", () => {
  it("sends through Resend with the key, the sender and a reply address", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchStub = async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return new Response(JSON.stringify({ id: "x" }), { status: 200 });
    };
    const mailer = createResendMailer({ apiKey: "re_test", from: RESEND_TEST_SENDER, fetch: fetchStub });
    await mailer.send({ to: "owner@example.com", subject: "S", text: "T", replyTo: "someone@example.com" });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(new Headers(calls[0].init.headers).get("authorization")).toBe("Bearer re_test");
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      from: RESEND_TEST_SENDER,
      to: ["owner@example.com"],
      subject: "S",
      text: "T",
      reply_to: "someone@example.com",
    });
  });

  it("fails loudly when Resend refuses, and never repeats the key in the error", async () => {
    const mailer = createResendMailer({ apiKey: "re_secret", from: RESEND_TEST_SENDER, fetch: async () => new Response("no", { status: 403 }) });
    await expect(mailer.send({ to: "a@b.co", subject: "S", text: "T" })).rejects.toThrow(/403/);
    await expect(mailer.send({ to: "a@b.co", subject: "S", text: "T" })).rejects.not.toThrow(/re_secret/);
  });

  it("exists only when a key is configured", () => {
    expect(mailerFromEnv({})).toBeNull();
    expect(mailerFromEnv({ RESEND_API_KEY: "re_test" })).not.toBeNull();
  });
});
