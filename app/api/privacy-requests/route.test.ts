import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/privacy-requests/route";

// On fake claims, as a Preview runs, requests are kept in memory: no database is touched.
beforeAll(() => {
  vi.stubEnv("DEV_FAKE_CLAIMS", "on");
});

afterAll(() => {
  vi.unstubAllEnvs();
});
function send(body: unknown, type = "application/json") {
  return POST(
    new Request("http://localhost:3000/api/privacy-requests", {
      method: "POST",
      headers: { "content-type": type },
      body: type === "application/json" ? JSON.stringify(body) : (body as string),
    }),
  );
}

describe("POST /api/privacy-requests", () => {
  it("keeps a valid request", async () => {
    const response = await send({ kind: "name", entry: "MS-000342", relation: "mine", details: "", reply: "" });
    expect(response.status).toBe(201);
  });

  it("keeps a request even when its notice cannot be sent", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("PRIVACY_INBOX", "owner@example.com");
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async () => new Response("down", { status: 503 }));
    const response = await send({ kind: "other", details: "What do you keep?" });
    expect(response.status).toBe(201);
    expect(quiet).toHaveBeenCalledWith("The privacy notice could not be sent.", "Resend refused the mail with status 503");
    vi.unstubAllGlobals();
    quiet.mockRestore();
    vi.stubEnv("RESEND_API_KEY", "");
  });

  it("names the field to fix", async () => {
    const response = await send({ kind: "name", entry: "", relation: "mine" });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ field: "entry" });
  });

  it("answers a filled trap as if kept, and refuses what is not the form", async () => {
    expect((await send({ kind: "nonsense", website: "https://spam.example" })).status).toBe(201);
    expect((await send("not json", "text/plain")).status).toBe(400);
  });

  it("sends a form posted without scripts back to the page", async () => {
    const response = await send("kind=name&entry=2027-03-14+09%3A41&relation=someone-else", "application/x-www-form-urlencoded");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("http://localhost:3000/privacy?request=sent#request");
  });

  it("answers in the language of the page that asked, and sends its form back there", async () => {
    const refused = await send({ kind: "name", entry: "", relation: "mine", site_language: "ar" });
    expect(await refused.json()).toMatchObject({ field: "entry", message: "اذكر رابط القيد، أو تاريخه ودقيقته، أو رقمه في السجل." });
    const posted = await send("kind=name&entry=2027-03-14+09%3A41&relation=mine&site_language=ar", "application/x-www-form-urlencoded");
    expect(posted.headers.get("location")).toBe("http://localhost:3000/ar/privacy?request=sent#request");
    // And in French and Spanish.
    const french = await send({ kind: "name", entry: "", relation: "mine", site_language: "fr" });
    expect(await french.json()).toMatchObject({ field: "entry", message: "Indiquez le lien de l'inscription, sa date et sa minute, ou son numéro de registre." });
    const spanish = await send("kind=name&entry=2027-03-14+09%3A41&relation=mine&site_language=es", "application/x-www-form-urlencoded");
    expect(spanish.headers.get("location")).toBe("http://localhost:3000/es/privacy?request=sent#request");
    // A language the site is not written in is English's.
    const unknown = await send("kind=name&entry=&site_language=xx", "application/x-www-form-urlencoded");
    expect(unknown.headers.get("location")).toBe("http://localhost:3000/privacy?request=invalid#request");
  });
});
