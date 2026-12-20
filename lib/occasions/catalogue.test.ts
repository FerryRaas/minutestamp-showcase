import { describe, expect, it } from "vitest";

import { CERTIFICATE_LANGUAGES } from "@/lib/certificate/languages";
import { defaultOccasionsConfig, validateOccasionsConfig } from "@/lib/occasions/catalogue";
import { COUNTRY_NAMES } from "@/lib/occasions/data/country-names";
import { NATIONAL_DAYS } from "@/lib/occasions/data/national-days";
import type { DatedOccasion, OccasionsConfig } from "@/lib/occasions/types";

// The occasions catalogue as configuration (invariant 10), held to its own rules.

describe("national days", () => {
  const MEMBERS_AND_OBSERVERS = (
    "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH " +
    "CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR " +
    "GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW " +
    "KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP " +
    "NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC " +
    "SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US " +
    "UY UZ VU VE VN YE ZM ZW VA PS"
  ).split(" ");

  it("cover every member and observer state of the United Nations", () => {
    expect(MEMBERS_AND_OBSERVERS).toHaveLength(195);
    const covered = new Set([
      ...defaultOccasionsConfig.dated.flatMap((occasion) => (occasion.country === null ? [] : [occasion.country.slice(0, 2)])),
      ...defaultOccasionsConfig.buyerDated.flatMap((occasion) => (occasion.country === null ? [] : [occasion.country])),
      // Saint Patrick's Day, a global occasion, is Ireland's national day.
      "IE",
    ]);
    expect(MEMBERS_AND_OBSERVERS.filter((code) => !covered.has(code))).toEqual([]);
    expect([...covered].filter((code) => !MEMBERS_AND_OBSERVERS.includes(code))).toEqual([]);
  });

  it("stand in for the United Kingdom with the days of its nations", () => {
    const uk = defaultOccasionsConfig.dated.filter((occasion) => occasion.country?.startsWith("GB"));
    expect(uk.map((occasion) => occasion.country)).toEqual(["GB-ENG", "GB-SCT", "GB-WLS"]);
  });

  it("name every country in every certificate language", () => {
    for (const { country } of NATIONAL_DAYS) {
      for (const language of CERTIFICATE_LANGUAGES) {
        expect(COUNTRY_NAMES[country]?.[language], `${country} in ${language}`).toBeTruthy();
      }
    }
  });
});

describe("validateOccasionsConfig", () => {
  const valentines = defaultOccasionsConfig.dated.find((occasion) => occasion.id === "valentines-day") as DatedOccasion;
  const canada = defaultOccasionsConfig.dated.find((occasion) => occasion.id === "national-ca-canada-day") as DatedOccasion;
  const withDated = (dated: DatedOccasion[]): OccasionsConfig => ({ ...defaultOccasionsConfig, dated });

  it("accepts the catalogue", () => {
    expect(() => validateOccasionsConfig(defaultOccasionsConfig)).not.toThrow();
  });

  it("rejects a duplicate id", () => {
    expect(() => validateOccasionsConfig(withDated([valentines, valentines]))).toThrow(/duplicate/);
  });

  it("rejects an occasion without a name in a certificate language", () => {
    const unnamed = { ...valentines, names: { ...valentines.names, ar: "" } };
    expect(() => validateOccasionsConfig(withDated([unnamed]))).toThrow(/name/);
  });

  it("rejects a day no month has", () => {
    const impossible = { ...valentines, rule: { kind: "fixed", month: 2, day: 30 } as const };
    expect(() => validateOccasionsConfig(withDated([impossible]))).toThrow(/date/);
  });

  it("rejects a national day as a default", () => {
    expect(() => validateOccasionsConfig(withDated([{ ...canada, isDefault: true }]))).toThrow(/default/);
  });

  it("rejects a country it cannot name", () => {
    expect(() => validateOccasionsConfig(withDated([{ ...canada, country: "XX" }]))).toThrow(/country/);
  });

  it("rejects a weekday rule that can never fall", () => {
    const never = { ...valentines, rule: { kind: "nth-weekday", month: 5, weekday: 0, nth: 6, offsetDays: 0 } as const };
    expect(() => validateOccasionsConfig(withDated([never]))).toThrow(/nth/);
  });
});
