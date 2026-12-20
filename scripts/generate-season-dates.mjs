// Generates lib/pricing/data/season-dates.ts: the UTC calendar dates of the March and
// September equinoxes and the June and December solstices, for every year in the
// claimable range. The pricing spec puts these dates in the Notable band, and the band
// has to be the day the event actually happened, so the list cannot be a fixed
// month-day rule.
//
// Method: Meeus, Astronomical Algorithms, ch. 27 (tables 27.B and 27.C), which yields
// Dynamical Time, converted to UT with the Espenak & Meeus Delta T polynomials.
// Meeus states the method is within about 51 seconds for this era, so every event
// falling near a UTC midnight was checked by hand against an independent table
// (worldspaceflight.com, which publishes UT to the second). All eight such events
// agreed on the date, the closest being the June 2008 solstice at 23:59:15 UT on
// 2008-06-20.
//
// Extended to 2050, when the range began to grow a year each January and 2050
// became the furthest it opens. Two events of 2028 to 2050 fall within twenty minutes of a
// UTC midnight, and both agree on the date with Espenak's table of the century
// (astropixels.com, 2001 to 2100, in GMT): the March 2040 equinox at 00:11, and the
// December 2043 solstice at 00:01:28 here, 00:02 there, on 2043-12-22. The Delta T
// polynomial used below holds to 2050 and no further; a later last year needs another.
//
// Run: node scripts/generate-season-dates.mjs

import { writeFileSync } from "node:fs";

const RAD = Math.PI / 180;

const FIRST_YEAR = 1950;
const LAST_YEAR = 2050;

const TERMS = [
  [485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186],
  [182, 27.85, 445267.112], [156, 73.14, 45036.886], [136, 171.52, 22518.443],
  [77, 222.54, 65928.934], [74, 296.72, 3034.906], [70, 243.58, 9037.513],
  [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226],
  [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417],
  [18, 155.12, 67555.328], [17, 288.79, 4562.452], [16, 198.04, 62894.029],
  [14, 199.76, 31436.921], [12, 95.39, 14577.848], [12, 288.79, 31931.756],
  [12, 317.85, 34777.259], [9, 460.79, 1222.114], [8, 515.17, 16859.074],
];

const JDE0 = {
  march: [2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057],
  june: [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.0003],
  september: [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078],
  december: [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032],
};

function jdeOf(event, year) {
  const Y = (year - 2000) / 1000;
  const [a, b, c, d, e] = JDE0[event];
  const jde0 = a + b * Y + c * Y ** 2 + d * Y ** 3 + e * Y ** 4;
  const T = (jde0 - 2451545.0) / 36525;
  const W = (35999.373 * T - 2.47) * RAD;
  const dLambda = 1 + 0.0334 * Math.cos(W) + 0.0007 * Math.cos(2 * W);
  let S = 0;
  for (const [A, B, C] of TERMS) S += A * Math.cos((B + C * T) * RAD);
  return jde0 + (0.00001 * S) / dLambda;
}

function deltaTSeconds(year) {
  if (year < 1961) {
    const t = year - 1950;
    return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547;
  }
  if (year < 1986) {
    const t = year - 1975;
    return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718;
  }
  if (year < 2005) {
    const t = year - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3
      + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  }
  const t = year - 2000;
  return 62.92 + 0.32217 * t + 0.005589 * t ** 2;
}

function jdToUtcDate(jd) {
  const z = Math.floor(jd + 0.5);
  const f = jd + 0.5 - z;
  let a = z;
  if (z >= 2299161) {
    const alpha = Math.floor((z - 1867216.25) / 36524.25);
    a = z + 1 + alpha - Math.floor(alpha / 4);
  }
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const dayWithFraction = b - d - Math.floor(30.6001 * e) + f;
  const day = Math.floor(dayWithFraction);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  const pad = (n) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

const dates = [];
for (let year = FIRST_YEAR; year <= LAST_YEAR; year += 1) {
  for (const event of ["march", "june", "september", "december"]) {
    dates.push(jdToUtcDate(jdeOf(event, year) - deltaTSeconds(year) / 86400));
  }
}
dates.sort();

const lines = [];
for (let i = 0; i < dates.length; i += 4) {
  lines.push(`  ${dates.slice(i, i + 4).map((d) => `"${d}"`).join(", ")},`);
}

const file = `// GENERATED FILE. Do not edit by hand.
// Regenerate with: node scripts/generate-season-dates.mjs
//
// UTC dates of the equinoxes and solstices, ${FIRST_YEAR} to ${LAST_YEAR}, one entry per
// event, sorted. Source and verification are documented in the generator.

export const SEASON_DATES: readonly string[] = [
${lines.join("\n")}
];
`;

const out = new URL("../lib/pricing/data/season-dates.ts", import.meta.url);
writeFileSync(out, file);
console.log(`wrote ${dates.length} dates to ${out.pathname}`);
