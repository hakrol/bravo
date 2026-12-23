import { agricultureMinimumWageRates, getAgricultureMinimumWageForDate } from "./agriculture-minimum-wage";
import { automotiveMinimumWageHistory, automotiveSources } from "./automotive-minimum-wage";
import { cleaningMinimumWageRates, getCleaningMinimumWageForDate } from "./cleaning-minimum-wage";
import { coachMinimumWage, coachMinimumWageHistory, coachSources } from "./coach-minimum-wage";
import { constructionMinimumWageRates, getConstructionMinimumWageForDate } from "./construction-minimum-wage";
import { electricianMinimumWageRates, getElectricianMinimumWageForDate } from "./electrician-minimum-wage";
import { freightMinimumWage, freightMinimumWageHistory, freightSources, getFreightHistoryPeriods } from "./freight-minimum-wage";
import { minimumWageIndustries, type MinimumWageIndustry } from "./minimum-wage-calculator";
import { restaurantMinimumWageRates, getRestaurantMinimumWageForDate } from "./restaurant-minimum-wage";
import { getRetailRateSetForDate, retailRateKeys, retailRateLabels, retailTariffRateSets } from "./retail-tariff";

export type MinimumWagePeriod = {
  effectiveFrom: string;
  effectiveTo: string | null;
  hourlyRate: number | null;
};

export type MinimumWageCategoryData = {
  id: string;
  label: string;
  periods: MinimumWagePeriod[];
  current: MinimumWagePeriod | null;
};

export type MinimumWageIndustryData = {
  id: string;
  label: string;
  kind: "statutory" | "tariff";
  scopeNote: string;
  detailHref: string;
  sourceTitle: string;
  sourceUrl: string;
  verifiedAt: string;
  defaultCategoryId: string;
  categories: MinimumWageCategoryData[];
};

export type MinimumWageSectionData = {
  asOf: string;
  defaultIndustryId: string;
  industries: MinimumWageIndustryData[];
};

type IndustryId = "construction" | "electrical" | "cleaning" | "hospitality" | "agriculture" | "automotive" | "freight" | "coach" | "retail";

// Samme yrkesutvalg som produksjonssidens minstelønnslenker, supplert med bil og transport.
export const professionMinimumWageIndustries: Readonly<Record<string, readonly IndustryId[]>> = {
  "6113": ["agriculture", "construction"],
  "6121": ["agriculture"],
  "9212": ["agriculture"],
  "9214": ["agriculture"],
  "7112": ["construction"],
  "7113": ["construction"],
  "7114": ["construction"],
  "7115": ["construction"],
  "7119": ["construction"],
  "7121": ["construction"],
  "7122": ["construction"],
  "7123": ["construction"],
  "7124": ["construction"],
  "7125": ["construction"],
  "7126": ["construction"],
  "7127": ["construction"],
  "7131": ["construction"],
  "7132": ["construction", "automotive"],
  "7213": ["construction"],
  "7542": ["construction"],
  "8342": ["construction"],
  "9313": ["construction"],
  "9112": ["cleaning"],
  "9111": ["cleaning"],
  "5151": ["cleaning"],
  "7411": ["electrical"],
  "5223": ["retail"],
  "3434": ["hospitality"],
  "4224": ["hospitality"],
  "5120": ["hospitality"],
  "5131": ["hospitality"],
  "5132": ["hospitality"],
  "5246": ["hospitality"],
  "9412": ["hospitality"],
  "1411": ["hospitality"],
  "1412": ["hospitality"],
  "7231": ["automotive"],
  "9122": ["automotive"],
  "8322": ["freight"],
  "8331": ["coach"],
  "8332": ["freight"],
};

type SourcePeriod = {
  effectiveFrom: string | null;
  effectiveTo: string | null;
  status?: string;
  sourceTitle?: string;
  sourceUrl?: string;
  verifiedAt?: string;
};

/** Beholder reelle gyldighetsperioder, også når selve satsen mangler. */
export function normalizeMinimumWagePeriods(
  rows: readonly (SourcePeriod & { hourlyRate: number | null | undefined })[],
  asOf: string,
): MinimumWagePeriod[] {
  assertIsoDate(asOf);
  return rows
    .filter((row): row is typeof row & { effectiveFrom: string } =>
      row.status !== "proposed" && isIsoDate(row.effectiveFrom) && row.effectiveFrom <= asOf &&
      (row.effectiveTo === null || (isIsoDate(row.effectiveTo) && row.effectiveFrom <= row.effectiveTo)))
    .map((row) => ({
      effectiveFrom: row.effectiveFrom,
      effectiveTo: row.effectiveTo,
      hourlyRate: typeof row.hourlyRate === "number" && Number.isFinite(row.hourlyRate) && row.hourlyRate >= 0 ? row.hourlyRate : null,
    }))
    .sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
}

export function getCurrentMinimumWagePeriod(periods: readonly MinimumWagePeriod[], asOf: string): MinimumWagePeriod | null {
  assertIsoDate(asOf);
  const matches = periods.filter((period) => period.effectiveFrom <= asOf && (period.effectiveTo === null || asOf <= period.effectiveTo));
  if (matches.length > 1) throw new Error(`Flere minstelønnssatser gjelder for ${asOf}.`);
  return matches[0] ?? null;
}

export function getOsloDate(date = new Date()): string {
  if (Number.isNaN(date.getTime())) throw new Error("Ugyldig dato.");
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Oslo", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function getProfessionMinimumWageData(occupationCode: string, asOf = getOsloDate()): MinimumWageSectionData | null {
  assertIsoDate(asOf);
  const industryIds = professionMinimumWageIndustries[occupationCode];
  if (!industryIds) return null;
  const industries = industryIds.map((id) => getIndustry(id, occupationCode, asOf));
  return { asOf, defaultIndustryId: industryIds[0], industries };
}

function getIndustry(id: IndustryId, occupationCode: string, asOf: string): MinimumWageIndustryData {
  if (id === "retail") return getRetailIndustry(asOf);
  const industry = minimumWageIndustries.find((item) => item.id === id)!;
  switch (id) {
    case "construction":
      return makeIndustry(industry, constructionMinimumWageRates, getConstructionMinimumWageForDate(asOf), occupationCode === "9313" ? "unskilled-new" : "skilled", asOf,
        (row, category) => categoryRate({ skilled: row.skilledRate, "unskilled-new": row.unskilledNoExperienceRate, "unskilled-experienced": row.unskilledOneYearRate, youth: row.under18Rate }, category));
    case "electrical":
      return makeIndustry(industry, electricianMinimumWageRates, getElectricianMinimumWageForDate(asOf), "skilled", asOf,
        (row, category) => categoryRate({ skilled: row.skilledRate, other: row.otherRate }, category));
    case "cleaning":
      return makeIndustry(industry, cleaningMinimumWageRates, getCleaningMinimumWageForDate(asOf), "adult", asOf,
        (row, category) => categoryRate({ adult: row.adultRate, youth: row.under18Rate }, category));
    case "hospitality":
      return makeIndustry(industry, restaurantMinimumWageRates, getRestaurantMinimumWageForDate(asOf), "adult", asOf,
        (row, category) => categoryRate({ under17: row.under17Rate, age17: row.age17Rate, "young-adult": row.age18Rate, adult: row.adultRate }, category));
    case "agriculture":
      return makeIndustry(industry, agricultureMinimumWageRates, getAgricultureMinimumWageForDate(asOf), "permanent", asOf, (row, category) => {
        const baseId = category.replace(/-skilled$/, "");
        const base = categoryRate({ "seasonal-youth": row.seasonalUnder18Rate, "seasonal-new": row.seasonalAdultUpTo12WeeksRate, "seasonal-experienced": row.seasonalAdultOver12WeeksRate, "permanent-youth": row.permanentUnder18Rate, permanent: row.permanentUnskilledRate }, baseId);
        return base === undefined ? undefined : base + (category.endsWith("-skilled") ? row.skilledSupplement : 0);
      });
    case "automotive":
      return makeIndustry(industry, automotiveMinimumWageHistory, null, occupationCode === "9122" ? "helper18Plus" : "newlyQualifiedSkilled", asOf,
        (row, category) => categoryRate({ newlyQualifiedSkilled: row.newlyQualifiedSkilled, skilledOneYear: row.skilledOneYear, helper18Plus: row.helper18Plus, helperOneYear: row.helperOneYear }, category),
        { sourceTitle: "Arbeidstilsynet – minstelønn i bilbransjen", sourceUrl: automotiveSources.regulation, verifiedAt: automotiveMinimumWageHistory.at(-1)!.verifiedAt });
    case "freight": {
      // Varebilkoden omfatter også drosje. Bare godstransport innenfor dokumentert virkeområde omfattes.
      const rows = occupationCode === "8322" ? getFreightHistoryPeriods().filter((row) => row.vehicleWeightOverKg === 2500) : freightMinimumWageHistory;
      return makeIndustry(industry, rows, null, "ordinary", asOf, (row) => row.hourlyRate,
        { sourceTitle: "Arbeidstilsynet – minstelønn i godstransport", sourceUrl: freightSources.regulation, verifiedAt: freightMinimumWage.verifiedAt });
    }
    case "coach":
      return makeIndustry(industry, coachMinimumWageHistory, null, "ordinary", asOf, (row) => row.hourlyRate,
        { sourceTitle: "Arbeidstilsynet – minstelønn for persontransport med turbil", sourceUrl: coachSources.regulation, verifiedAt: coachMinimumWage.verifiedAt });
  }
}

function makeIndustry<T extends SourcePeriod>(
  industry: MinimumWageIndustry,
  rows: readonly T[],
  currentRow: T | null,
  defaultCategoryId: string,
  asOf: string,
  getRate: (row: T, categoryId: string) => number | null | undefined,
  source?: { sourceTitle: string; sourceUrl: string; verifiedAt: string },
): MinimumWageIndustryData {
  const sourceRow = currentRow ?? rows.filter((row) => row.status !== "proposed" && row.effectiveFrom !== null && row.effectiveFrom <= asOf).at(-1) ?? rows[0];
  return {
    id: industry.id,
    label: industry.label,
    kind: "statutory",
    scopeNote: industry.scopeNote,
    detailHref: industry.detailHref!,
    sourceTitle: source?.sourceTitle ?? sourceRow.sourceTitle!,
    sourceUrl: source?.sourceUrl ?? sourceRow.sourceUrl!,
    verifiedAt: source?.verifiedAt ?? sourceRow.verifiedAt!,
    defaultCategoryId,
    categories: industry.categories.map(({ id, label }) => {
      const periods = normalizeMinimumWagePeriods(rows.map((row) => ({ ...row, hourlyRate: getRate(row, id) })), asOf);
      return { id, label, periods, current: getCurrentMinimumWagePeriod(periods, asOf) };
    }),
  };
}

function getRetailIndustry(asOf: string): MinimumWageIndustryData {
  const source = getRetailRateSetForDate(asOf) ?? retailTariffRateSets.filter((set) => set.effectiveFrom <= asOf).at(-1) ?? retailTariffRateSets[0];
  return {
    id: "retail",
    label: "Butikk – Virke–HK",
    kind: "tariff",
    scopeNote: "Landsoverenskomsten Virke–HK gjelder når arbeidsforholdet er omfattet av avtalen. Butikk har ingen generell lovpålagt minstelønn; riktig lønnstrinn avhenger blant annet av alder, praksis og utdanning.",
    detailHref: "/minstelonn/minstelonn-butikkmedarbeider",
    sourceTitle: source.sourceTitle,
    sourceUrl: source.sourceUrl,
    verifiedAt: source.verifiedAt,
    defaultCategoryId: "step1",
    categories: retailRateKeys.map((id) => {
      const periods = normalizeMinimumWagePeriods(retailTariffRateSets.map((set) => ({ ...set, hourlyRate: set.rates[id].hourly })), asOf);
      return { id, label: retailRateLabels[id], periods, current: getCurrentMinimumWagePeriod(periods, asOf) };
    }),
  };
}

function isIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function categoryRate(rates: Readonly<Record<string, number>>, categoryId: string): number | undefined {
  return rates[categoryId];
}

function assertIsoDate(value: string): void {
  if (!isIsoDate(value)) throw new Error(`Ugyldig dato: ${value}`);
}
