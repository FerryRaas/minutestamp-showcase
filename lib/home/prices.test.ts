import { describe, expect, it } from "vitest";

import { glideSteps, lowestPrice, pricesFinePrint } from "@/lib/home/prices";
import { defaultPricingConfig, type PricingConfig } from "@/lib/pricing/config";

// `/`, Prices, published: every figure comes from the pricing config.
describe("the home page's prices", () => {
  it("start at a standard minute of a standard date far ahead", () => {
    expect(lowestPrice()).toBe("$6");
  });

  it("walk the four steps of the glide, each with when it applies", () => {
    expect(glideSteps()).toEqual([
      { band: "catalogue", name: "Open", amount: "$6", when: "More than 180 days away" },
      { band: "approaching", name: "Approaching", amount: "$8", when: "180 to 31 days away" },
      { band: "imminent", name: "Imminent", amount: "$10", when: "The final 30 days" },
      { band: "archive", name: "Archive", amount: "$12", when: "Once the date has passed" },
    ]);
  });

  it("names what costs more, which since M7.9 is dates alone", () => {
    expect(pricesFinePrint()).toBe(
      "For a standard minute of a standard date. Notable and marquee dates (×1.25 and ×1.5, such as an equinox " +
        "or 14 February) cost more. All of them climb the same steps, and none ever falls.",
    );
  });

  // M7.13 took the 13th off the notable list; the example follows whatever the list holds.
  it("gives a notable day of the month as its example while the list has one", () => {
    const config: PricingConfig = {
      ...defaultPricingConfig,
      dates: { ...defaultPricingConfig.dates, notable_days_of_month: [13] },
    };
    expect(pricesFinePrint(config)).toContain("such as the 13th or 14 February");
  });

  it("follow the config when it changes", () => {
    const config: PricingConfig = {
      ...defaultPricingConfig,
      glide: { ...defaultPricingConfig.glide, catalogue_floor_cents: 900 },
      minutes: { ...defaultPricingConfig.minutes, standard_cents: 800 },
    };
    expect(lowestPrice(config)).toBe("$9");
    expect(glideSteps(config)[0]).toMatchObject({ amount: "$9" });
  });
});
