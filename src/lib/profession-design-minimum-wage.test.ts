import assert from "node:assert/strict";
import test from "node:test";
import { agricultureMinimumWageRates, getAgricultureMinimumWageForDate } from "./agriculture-minimum-wage";
import { automotiveMinimumWageHistory, automotiveSources } from "./automotive-minimum-wage";
import { cleaningMinimumWageRates, getCleaningMinimumWageForDate } from "./cleaning-minimum-wage";
import { coachMinimumWageHistory, coachSources } from "./coach-minimum-wage";
import { constructionMinimumWageRates, getConstructionMinimumWageForDate } from "./construction-minimum-wage";
import { electricianMinimumWageRates, getElectricianMinimumWageForDate } from "./electrician-minimum-wage";
import { freightMinimumWageHistory, freightSources } from "./freight-minimum-wage";
import { getRetailRateSetForDate, retailTariffRateSets } from "./retail-tariff";
import { getRestaurantMinimumWageForDate, restaurantMinimumWageRates } from "./restaurant-minimum-wage";
import { getCurrentMinimumWagePeriod, getOsloDate, getProfessionMinimumWageData, normalizeMinimumWagePeriods, professionMinimumWageIndustries } from "./profession-design-minimum-wage";

const TODAY = "2026-12-22";

function industryFor(code: string, asOf = TODAY) {
  const data = getProfessionMinimumWageData(code, asOf);
  assert.ok(data, code);
  return data.industries[0];
}

function defaultRate(code: string, asOf = TODAY) {
  const industry = industryFor(code, asOf);
  const category = industry.categories.find((item) => item.id === industry.defaultCategoryId);
  assert.ok(category, `Standardsats for ${code}`);
  return category.current;
}

test("alle 36 eksisterende og fem nye yrkeskoblinger er med, uten fisk eller verft", () => {
  const expected = {
    agriculture: ["6113", "6121", "9212", "9214"],
    construction: ["7112", "7113", "7114", "7115", "7119", "7121", "7122", "7123", "7124", "7125", "7126", "7127", "7131", "7132", "7213", "7542", "8342", "9313"],
    cleaning: ["9112", "9111", "5151"],
    electrical: ["7411"],
    retail: ["5223"],
    hospitality: ["3434", "4224", "5120", "5131", "5132", "5246", "9412", "1411", "1412"],
    automotive: ["7231", "9122"],
    freight: ["8322", "8332"],
    coach: ["8331"],
  };
  assert.equal(Object.keys(professionMinimumWageIndustries).length, 41);
  for (const [industry, codes] of Object.entries(expected)) {
    for (const code of codes) {
      const data = getProfessionMinimumWageData(code, TODAY)!;
      assert.equal(data.defaultIndustryId, industry, code);
      assert.equal(data.asOf, TODAY);
      assert.ok(data.industries.every((item) => item.categories.length > 0));
    }
  }
  assert.equal(getProfessionMinimumWageData("3153", TODAY), null, "flygere");
  assert.equal(getProfessionMinimumWageData("7511", TODAY), null, "fiskeindustri er ikke inkludert");
  assert.equal(getProfessionMinimumWageData("9999", TODAY), null);
});

test("flerbransjeyrker beholder den eksisterende bransjen først", () => {
  assert.deepEqual(getProfessionMinimumWageData("6113", TODAY)?.industries.map((item) => item.id), ["agriculture", "construction"]);
  assert.deepEqual(getProfessionMinimumWageData("7132", TODAY)?.industries.map((item) => item.id), ["construction", "automotive"]);
});

test("standardsatser fra alle ni kilder samsvarer med de eksisterende datovelgerne og datasettene", () => {
  const cases = [
    ["7112", "skilled", getConstructionMinimumWageForDate(TODAY)!.skilledRate],
    ["7411", "skilled", getElectricianMinimumWageForDate(TODAY)!.skilledRate],
    ["9112", "adult", getCleaningMinimumWageForDate(TODAY)!.adultRate],
    ["5131", "adult", getRestaurantMinimumWageForDate(TODAY)!.adultRate],
    ["6113", "permanent", getAgricultureMinimumWageForDate(TODAY)!.permanentUnskilledRate],
    ["7231", "newlyQualifiedSkilled", automotiveMinimumWageHistory.at(-1)!.newlyQualifiedSkilled],
    ["8332", "ordinary", freightMinimumWageHistory.at(-1)!.hourlyRate],
    ["8331", "ordinary", coachMinimumWageHistory.at(-1)!.hourlyRate],
    ["5223", "step1", getRetailRateSetForDate(TODAY)!.rates.step1.hourly],
  ] as const;
  for (const [code, categoryId, rate] of cases) {
    assert.equal(industryFor(code).defaultCategoryId, categoryId, code);
    assert.equal(defaultRate(code)?.hourlyRate, rate, code);
  }
  assert.equal(industryFor("9313").defaultCategoryId, "unskilled-new");
  assert.equal(defaultRate("9313")?.hourlyRate, getConstructionMinimumWageForDate(TODAY)!.unskilledNoExperienceRate);
  assert.equal(industryFor("9122").defaultCategoryId, "helper18Plus");
  assert.equal(defaultRate("9122")?.hourlyRate, automotiveMinimumWageHistory.at(-1)!.helper18Plus);
});

test("tariffsatser merkes som avtale og lovsatser som forskrift med riktige målsider", () => {
  const expected = [
    ["7112", "bygg"], ["7411", "elektriker"], ["9112", "renholder"], ["5131", "restaurant"],
    ["6113", "jordbruk-gartneri"], ["7231", "bilbransjen"], ["8332", "godstransport"], ["8331", "turbil"],
  ];
  for (const [code, slug] of expected) {
    const industry = industryFor(code);
    assert.equal(industry.kind, "statutory");
    assert.equal(industry.detailHref, `/minstelonn/minstelonn-${slug}`);
    assert.ok(industry.scopeNote.length > 50);
    assert.ok(industry.sourceTitle);
    assert.match(industry.sourceUrl, /^https:\/\//);
    assert.match(industry.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
  }
  const retail = industryFor("5223");
  assert.equal(retail.kind, "tariff");
  assert.equal(retail.detailHref, "/minstelonn/minstelonn-butikkmedarbeider");
  assert.match(retail.scopeNote, /ingen generell lovpålagt minstelønn/);
  assert.match(retail.scopeNote, /Virke–HK/);
});

test("faktiske kontrolldatoer og kildehenvisninger bevares", () => {
  assert.equal(industryFor("6113").verifiedAt, "2026-09-27");
  assert.equal(industryFor("5223").verifiedAt, "2026-09-19");
  assert.equal(industryFor("7112").verifiedAt, getConstructionMinimumWageForDate(TODAY)!.verifiedAt);
  assert.equal(industryFor("7231").sourceUrl, automotiveSources.regulation);
  assert.equal(industryFor("8332").sourceUrl, freightSources.regulation);
  assert.equal(industryFor("8331").sourceUrl, coachSources.regulation);
  const historical = industryFor("7411", "2015-05-01");
  assert.equal(historical.sourceUrl, electricianMinimumWageRates[0].sourceUrl);
  assert.equal(historical.sourceTitle, electricianMinimumWageRates[0].sourceTitle);
});

test("nye satser velges på ikrafttredelsesdatoen og ikke tidligere", () => {
  const before = defaultRate("7112", "2026-11-05");
  const after = defaultRate("7112", "2026-11-06");
  assert.equal(before?.hourlyRate, getConstructionMinimumWageForDate("2026-11-05")!.skilledRate);
  assert.equal(after?.hourlyRate, getConstructionMinimumWageForDate("2026-11-06")!.skilledRate);
  assert.notEqual(before?.hourlyRate, after?.hourlyRate);
  assert.equal(before?.effectiveTo, "2026-11-05");
  assert.equal(after?.effectiveFrom, "2026-11-06");
  assert.ok(industryFor("7112", "2026-11-05").categories.every((category) => category.periods.every((period) => period.effectiveFrom <= "2026-11-05")));
  assert.equal(defaultRate("7112", "2016-09-22"), null);
  assert.equal(defaultRate("7112", "2016-09-23")?.effectiveFrom, "2016-09-23");
});

test("bilbransjen inneholder bare lovhistorikk fra juni 2026 og ingen tidligere tariffsatser", () => {
  const periods = industryFor("7231").categories[0].periods;
  assert.equal(periods.length, automotiveMinimumWageHistory.length);
  assert.equal(periods[0].effectiveFrom, "2026-06-15");
  assert.equal(defaultRate("7231", "2026-06-14"), null);
  assert.equal(defaultRate("7231", "2026-06-15")?.hourlyRate, automotiveMinimumWageHistory[0].newlyQualifiedSkilled);
});

test("varebilhistorikken starter ved virkeområdeendringen og lastebil beholder full historikk", () => {
  assert.equal(industryFor("8322").categories[0].periods[0].effectiveFrom, "2025-06-01");
  assert.equal(defaultRate("8322", "2025-05-31"), null);
  assert.equal(defaultRate("8322", "2025-06-01")?.hourlyRate, defaultRate("8332", "2025-06-01")?.hourlyRate);
  assert.equal(industryFor("8332").categories[0].periods[0].effectiveFrom, "2015-07-01");
  assert.match(industryFor("8322").scopeNote, /2,5 tonn/);
  assert.match(industryFor("8331").scopeNote, /Drosje/);
});

test("jordbrukets fagarbeidertillegg legges til samme dokumenterte grunnsats", () => {
  const agriculture = industryFor("6113");
  const base = agriculture.categories.find((category) => category.id === "permanent")!;
  const skilled = agriculture.categories.find((category) => category.id === "permanent-skilled")!;
  assert.equal(skilled.current!.hourlyRate, base.current!.hourlyRate! + getAgricultureMinimumWageForDate(TODAY)!.skilledSupplement);
  assert.equal(agriculture.categories.length, 10);
});

test("null, ugyldige satser, utløp og reelle hull gir ingen erstatningssatser", () => {
  const rows = [
    { effectiveFrom: "2024-01-01", effectiveTo: "2024-02-01", hourlyRate: 200 },
    { effectiveFrom: "2024-03-01", effectiveTo: "2024-04-01", hourlyRate: null },
    { effectiveFrom: "2024-05-01", effectiveTo: "2024-05-31", hourlyRate: NaN },
    { effectiveFrom: "2024-06-01", effectiveTo: "2024-06-30", hourlyRate: -1 },
    { effectiveFrom: "2024-07-01", effectiveTo: "2024-07-31", hourlyRate: undefined },
    { effectiveFrom: "2024-08-01", effectiveTo: "2024-08-31", hourlyRate: 0 },
    { effectiveFrom: "2024-09-01", effectiveTo: "2024-09-30", hourlyRate: Infinity },
  ];
  const periods = normalizeMinimumWagePeriods(rows, TODAY);
  assert.deepEqual(periods.map((period) => period.hourlyRate), [200, null, null, null, null, 0, null]);
  assert.equal(getCurrentMinimumWagePeriod(periods, "2024-02-10"), null);
  assert.equal(getCurrentMinimumWagePeriod(periods, TODAY), null);
  assert.equal(getCurrentMinimumWagePeriod(periods, "2024-03-01")?.hourlyRate, null);
});

test("forslag, fremtidige satser og ugyldige perioder utelates fra historikken", () => {
  const rows = [
    { effectiveFrom: "2024-01-01", effectiveTo: null, hourlyRate: 200, status: "active" },
    { effectiveFrom: "2024-05-01", effectiveTo: null, hourlyRate: 250, status: "proposed" },
    { effectiveFrom: null, effectiveTo: null, hourlyRate: 260, status: "proposed" },
    { effectiveFrom: "2027-01-01", effectiveTo: null, hourlyRate: 270, status: "active" },
    { effectiveFrom: "2024-02-30", effectiveTo: null, hourlyRate: 280 },
    { effectiveFrom: "2024-04-01", effectiveTo: "2024-03-31", hourlyRate: 290 },
  ];
  assert.deepEqual(normalizeMinimumWagePeriods(rows, TODAY), [{ effectiveFrom: "2024-01-01", effectiveTo: null, hourlyRate: 200 }]);
  assert.throws(() => getProfessionMinimumWageData("7411", "2026-02-30"), /Ugyldig dato/);
  assert.throws(() => getCurrentMinimumWagePeriod([{ effectiveFrom: "2024-01-01", effectiveTo: null, hourlyRate: 200 }, { effectiveFrom: "2024-02-01", effectiveTo: null, hourlyRate: 210 }], TODAY), /Flere minstelønnssatser/);
});

test("dagens dato beregnes i Europe/Oslo både ved vinter- og sommertid", () => {
  assert.equal(getOsloDate(new Date("2026-12-21T23:30:00Z")), "2026-12-22");
  assert.equal(getOsloDate(new Date("2026-06-21T22:30:00Z")), "2026-06-22");
  assert.throws(() => getOsloDate(new Date("invalid")), /Ugyldig dato/);
});

test("adapteren muterer ingen kildedata eller returnerte data mellom oppslag", () => {
  const datasets = [agricultureMinimumWageRates, automotiveMinimumWageHistory, cleaningMinimumWageRates, coachMinimumWageHistory, constructionMinimumWageRates, electricianMinimumWageRates, freightMinimumWageHistory, retailTariffRateSets, restaurantMinimumWageRates];
  const before = JSON.stringify(datasets);
  for (const code of Object.keys(professionMinimumWageIndustries)) getProfessionMinimumWageData(code, TODAY);
  assert.equal(JSON.stringify(datasets), before);
  const changed = industryFor("7411");
  changed.categories[0].periods[0].hourlyRate = 1;
  assert.equal(industryFor("7411").categories[0].periods[0].hourlyRate, electricianMinimumWageRates[0].skilledRate);
});
