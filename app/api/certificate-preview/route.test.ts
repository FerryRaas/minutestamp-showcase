import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/certificate-preview/route";

// The preview is drawn only for what could be claimed. The same checks as the claim
// itself run first, the refused words among them, so the preview cannot be used to set
// words under the registry's name that the registry would never take. It is answered to
// the one asking and kept by nobody: no cache, no address that can be shared.

// On fake claims, as a Preview deployment runs, nothing is counted in a database.
beforeAll(() => {
  vi.stubEnv("DEV_FAKE_CLAIMS", "on");
});

afterAll(() => {
  vi.unstubAllEnvs();
});

const valid = {
  date: "2027-03-14",
  minute_index: 581,
  display_name: "M. Okafor",
  message: "",
  name_public: true,
  occasion: null,
  certificate_language: "en",
};

function ask(body: unknown) {
  return POST(
    new Request("http://localhost:3000/api/certificate-preview", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/certificate-preview", () => {
  it("draws the certificate for the one asking, and lets nothing keep it", async () => {
    const response = await ask(valid);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
  }, 60_000);

  it("refuses what the claim itself would refuse, and says which field", async () => {
    const empty = await ask({ ...valid, display_name: "" });
    expect(empty.status).toBe(400);
    expect(await empty.json()).toMatchObject({ field: "display_name" });

    const closed = await ask({ ...valid, date: "2051-01-01" });
    expect(closed.status).toBe(400);
    expect(await closed.json()).toMatchObject({ field: "date" });
  });

  it("refuses a body it cannot read", async () => {
    expect((await ask("not json")).status).toBe(400);
  });
});
