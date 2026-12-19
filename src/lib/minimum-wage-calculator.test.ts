import assert from "node:assert/strict";
import test from "node:test";
import { calculateMinimumWage, getMinimumWageQuestions, minimumWageIndustries, parseMinimumWageNumber, type MinimumWageIndustryId, type MinimumWageInput } from "./minimum-wage-calculator";
import { automotiveMinimumWageHistory } from "./automotive-minimum-wage";
import { coachMinimumWageHistory } from "./coach-minimum-wage";
import { freightMinimumWageHistory } from "./freight-minimum-wage";

function input(industryId: MinimumWageIndustryId, age = 25, answers: Record<string, string> = {}): MinimumWageInput {
  return { industryId, age, employmentStatus: "ordinary", weeklyHours: 37.5, ownHourlyRate: null, answers: { scope: "yes", "tariff-exception": "no", ...answers } };
}
function matched(value: MinimumWageInput) {
  const result = calculateMinimumWage(value);
  assert.equal(result.status, "matched", JSON.stringify(result));
  if (result.status !== "matched") throw new Error("Forventet sats");
  return result;
}

const industryExamples: [MinimumWageIndustryId, Record<string, string>, number][] = [
  ["automotive", { qualification: "skilled", experience: "no" }, 249],
  ["construction", { qualification: "skilled" }, 276.48],
  ["electrical", { qualification: "skilled" }, 282.95],
  ["fish", { qualification: "production" }, 236.09],
  ["freight", {}, 244.5],
  ["agriculture", { employment: "permanent", qualification: "other" }, 182.8],
  ["hospitality", {}, 215.29],
  ["coach", {}, 229.62],
  ["cleaning", {}, 247.29],
  ["shipyard", { qualification: "helper" }, 211.49],
];
for (const [industry, answers, expected] of industryExamples) test(`gjeldende dokumentert sats i ${industry}`, () => {
  const result = matched(input(industry, 25, answers));
  assert.equal(result.hourlyRate, expected);
  assert.ok(result.industry.sourceUrl.startsWith("https://www.arbeidstilsynet.no/"));
  assert.equal(result.industry.verifiedAt, "2026-12-13");
});

test("ti unike bransjer med komplette kildeopplysninger og kategorier", () => {
  assert.equal(new Set(minimumWageIndustries.map((industry) => industry.id)).size, 10);
  for (const industry of minimumWageIndustries) {
    assert.match(industry.effectiveFrom, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Set(industry.categories.map((item) => item.id)).size, industry.categories.length);
    assert.ok(industry.categories.every((item) => Number.isFinite(item.hourlyRate) && item.hourlyRate > 0));
  }
});

test("bygg: ungdom, fagbrev og ett års erfaring", () => {
  for (const age of [16, 17]) assert.equal(matched(input("construction", age)).hourlyRate, 169.91);
  assert.equal(matched(input("construction", 18, { qualification: "other", experience: "no" })).hourlyRate, 250.63);
  assert.equal(matched(input("construction", 18, { qualification: "other", experience: "yes" })).hourlyRate, 260.45);
  assert.equal(matched(input("construction", 18, { qualification: "skilled" })).hourlyRate, 276.48);
});
test("bil: praksis etter fagbrev og egen aldersgrense for hjelpearbeidere", () => {
  assert.equal(matched(input("automotive", 18, { qualification: "skilled", experience: "yes" })).hourlyRate, 257);
  assert.equal(matched(input("automotive", 18, { qualification: "other", experience: "no" })).hourlyRate, 223.5);
  assert.equal(matched(input("automotive", 18, { qualification: "other", experience: "yes" })).hourlyRate, 228);
  assert.equal(calculateMinimumWage(input("automotive", 17, { qualification: "other" })).status, "unresolved");
});
test("elektro har egen sats for andre arbeidstakere", () => {
  assert.equal(matched(input("electrical", 18, { qualification: "other" })).hourlyRate, 254.27);
});
test("renhold bytter sats ved fylte 18 år", () => {
  for (const age of [16, 17]) assert.equal(matched(input("cleaning", age)).hourlyRate, 196.05);
  assert.equal(matched(input("cleaning", 18)).hourlyRate, 247.29);
});
test("restaurant: aldersgrensene og fire måneders opptjent praksis", () => {
  assert.equal(matched(input("hospitality", 16)).hourlyRate, 153.08);
  assert.equal(matched(input("hospitality", 17)).hourlyRate, 162.58);
  for (const age of [18, 19]) {
    assert.equal(matched(input("hospitality", age, { "four-months": "no" })).hourlyRate, 176.84);
    assert.equal(matched(input("hospitality", age, { "four-months": "yes" })).hourlyRate, 215.29);
    assert.equal(calculateMinimumWage(input("hospitality", age)).status, "needs-input");
    assert.equal(calculateMinimumWage(input("hospitality", age, { "four-months": "unsure" })).status, "unresolved");
  }
  assert.equal(matched(input("hospitality", 20, { "four-months": "no" })).hourlyRate, 215.29);
  assert.equal(matched(input("hospitality", 20, { "four-months": "unsure" })).hourlyRate, 215.29);
});
test("fisk: 80 prosent av riktig gruppe og 12-ukersregelen fra fylte 17", () => {
  for (const [qualification, adult] of [["production", 236.09], ["skilled", 252.09]] as const) {
    assert.equal(matched(input("fish", 16, { qualification })).hourlyRate, adult * 0.8);
    assert.equal(matched(input("fish", 17, { qualification, "twelve-weeks": "no" })).hourlyRate, adult * 0.8);
    assert.equal(matched(input("fish", 17, { qualification, "twelve-weeks": "yes" })).hourlyRate, adult);
    assert.equal(matched(input("fish", 18, { qualification })).hourlyRate, adult);
  }
  assert.equal(calculateMinimumWage(input("fish", 17, { qualification: "production" })).status, "needs-input");
});
test("jordbruk: 16/18/70 år, sesongtrinn og fagbrev", () => {
  const permanent = { employment: "permanent", qualification: "other" };
  for (const age of [15, 71]) assert.equal(calculateMinimumWage(input("agriculture", age, permanent)).status, "not-covered");
  assert.equal(matched(input("agriculture", 16, permanent)).hourlyRate, 152.4);
  for (const age of [18, 70]) assert.equal(matched(input("agriculture", age, permanent)).hourlyRate, 182.8);
  for (const [practice, expected] of [["up-to-12-weeks", 162.9], ["over-12-weeks", 168.4], ["over-6-months", 182.8]] as const) {
    const answers = { employment: "seasonal", qualification: "other", practice };
    assert.equal(matched(input("agriculture", 18, answers)).hourlyRate, expected);
    assert.equal(matched(input("agriculture", 18, { ...answers, qualification: "skilled" })).hourlyRate, expected + 14.5);
  }
  assert.equal(matched(input("agriculture", 17, { employment: "seasonal", qualification: "other", practice: "up-to-12-weeks" })).hourlyRate, 142.9);
  assert.equal(matched(input("agriculture", 17, { employment: "seasonal", qualification: "other", practice: "over-6-months" })).hourlyRate, 152.4);
});
test("verft: spesialarbeidere må være minst 18, uten automatisk omplassering", () => {
  assert.equal(calculateMinimumWage(input("shipyard", 17, { qualification: "specialist" })).status, "not-covered");
  assert.equal(matched(input("shipyard", 18, { qualification: "specialist" })).hourlyRate, 221.95);
  assert.equal(matched(input("shipyard", 18, { qualification: "skilled" })).hourlyRate, 232.55);
  assert.equal(matched(input("shipyard", 17, { qualification: "helper" })).hourlyRate, 211.49);
});

test("manglende og usikre vilkår gir aldri antatt sats", () => {
  const base = input("construction");
  for (const industry of minimumWageIndustries) {
    assert.equal(calculateMinimumWage({ ...input(industry.id), answers: {} }).status, "needs-input");
    assert.equal(calculateMinimumWage({ ...input(industry.id), employmentStatus: "apprentice" }).status, "not-covered");
    assert.equal(calculateMinimumWage({ ...input(industry.id), employmentStatus: "labour-market-measure" }).status, "not-covered");
    assert.equal(calculateMinimumWage({ ...input(industry.id), answers: { scope: "no" } }).status, "not-covered");
    assert.equal(calculateMinimumWage({ ...input(industry.id), answers: { scope: "unsure" } }).status, "unresolved");
  }
  assert.equal(calculateMinimumWage({ ...base, industryId: null }).status, "needs-input");
  assert.equal(calculateMinimumWage({ ...base, age: null }).status, "needs-input");
  assert.equal(calculateMinimumWage({ ...base, industryId: "other" }).status, "not-covered");
  assert.equal(calculateMinimumWage(input("cleaning", 18, { "tariff-exception": "yes" })).status, "not-covered");
  assert.equal(calculateMinimumWage(input("automotive", 18, { "tariff-exception": "unsure" })).status, "unresolved");
});
test("skjulte spørsmål og svar fra andre bransjer påvirker ikke satsen", () => {
  assert.equal(getMinimumWageQuestions("hospitality", 20, {}).some((item) => item.id === "four-months"), false);
  assert.equal(getMinimumWageQuestions("construction", 17, {}).some((item) => item.id === "qualification"), false);
  const result = matched(input("hospitality", 25, { qualification: "skilled", experience: "yes", "tariff-exception": "unsure" }));
  assert.equal(result.hourlyRate, 215.29);
});
test("sammenligner uten skjult avrunding, også ungdomssats med tre desimaler", () => {
  for (const [ownHourlyRate, position] of [[247.28, "below"], [247.29, "equal"], [247.30, "above"], [0, "below"]] as const) {
    const result = matched({ ...input("cleaning", 18), ownHourlyRate });
    assert.equal(result.comparison?.position, position);
    assert.ok(Math.abs(result.comparison!.percentDifference - (ownHourlyRate - 247.29) / 247.29 * 100) < 1e-9);
  }
  const fish = matched({ ...input("fish", 16, { qualification: "production" }), weeklyHours: 20.25, ownHourlyRate: 188.872 });
  assert.equal(fish.comparison?.position, "equal");
  assert.equal(fish.annualAmount, 236.09 * 0.8 * 20.25 * 52);
  assert.equal(fish.monthlyAmount, fish.annualAmount! / 12);
  assert.equal(matched(input("cleaning", 18)).comparison, null);
  assert.equal(matched({ ...input("cleaning", 18), weeklyHours: null }).annualAmount, null);
});
test("ugyldige tall gir kontrollert feilmelding", () => {
  for (const age of [12, 101, 17.5, Number.NaN, Infinity]) assert.equal(calculateMinimumWage(input("cleaning", age)).status, "invalid");
  for (const weeklyHours of [0, -1, 169, Number.NaN, Infinity]) assert.equal(calculateMinimumWage({ ...input("cleaning"), weeklyHours }).status, "invalid");
  for (const ownHourlyRate of [-1, Number.NaN, Infinity]) assert.equal(calculateMinimumWage({ ...input("cleaning"), ownHourlyRate }).status, "invalid");
});
test("leser norske desimaltall og avviser ufullstendig talltekst", () => {
  assert.equal(parseMinimumWageNumber(" 1 250,50 "), 1250.5);
  assert.equal(parseMinimumWageNumber("188.872"), 188.872);
  assert.equal(parseMinimumWageNumber(""), null);
  assert.equal(parseMinimumWageNumber("0"), 0);
  for (const value of ["-1", "1,2,3", "1.2.3", "abc", "Infinity", "12 kr", "1e5"]) assert.ok(Number.isNaN(parseMinimumWageNumber(value)));
});
test("bevarer tidligere lovsatser for bil og transport før novemberendringen", () => {
  assert.equal(automotiveMinimumWageHistory[0].newlyQualifiedSkilled, 223.5);
  assert.equal(automotiveMinimumWageHistory[0].effectiveTo, "2026-11-05");
  for (const [history, oldRate, newRate] of [[coachMinimumWageHistory, 218.62, 229.62], [freightMinimumWageHistory, 229, 244.5]] as const) {
    assert.equal(history.at(-2)?.hourlyRate, oldRate);
    assert.equal(history.at(-2)?.effectiveTo, "2026-11-05");
    assert.equal(history.at(-1)?.hourlyRate, newRate);
    assert.equal(history.at(-1)?.effectiveFrom, "2026-11-06");
  }
});
