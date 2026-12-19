import { agricultureMinimumWageRates } from "./agriculture-minimum-wage";
import { automotiveCategories, automotiveMinimumWage, automotiveSources } from "./automotive-minimum-wage";
import { cleaningMinimumWageRates } from "./cleaning-minimum-wage";
import { coachMinimumWage, coachSources } from "./coach-minimum-wage";
import { constructionMinimumWageRates } from "./construction-minimum-wage";
import { electricianMinimumWageRates } from "./electrician-minimum-wage";
import { freightMinimumWage, freightSources } from "./freight-minimum-wage";
import { restaurantMinimumWageRates } from "./restaurant-minimum-wage";

export const MINIMUM_WAGE_VERIFIED_AT = "2026-12-13";
export const MINIMUM_WAGE_OVERVIEW_URL = "https://www.arbeidstilsynet.no/lonn-og-ansettelse/lonn/minstelonn/";

export type MinimumWageIndustryId = "automotive" | "construction" | "electrical" | "fish" | "freight" | "agriculture" | "hospitality" | "coach" | "cleaning" | "shipyard";
export type MinimumWageCategory = Readonly<{ id: string; label: string; hourlyRate: number; note?: string }>;
export type MinimumWageIndustry = Readonly<{
  id: MinimumWageIndustryId;
  label: string;
  scopeNote: string;
  detailHref?: string;
  sourceUrl: string;
  effectiveFrom: string;
  verifiedAt: string;
  categories: readonly MinimumWageCategory[];
}>;
export type MinimumWageQuestion = Readonly<{
  id: string;
  label: string;
  hint?: string;
  options: readonly Readonly<{ value: string; label: string }>[];
}>;
export type MinimumWageInput = {
  industryId: MinimumWageIndustryId | "other" | null;
  age: number | null;
  employmentStatus: "ordinary" | "apprentice" | "labour-market-measure";
  answers: Readonly<Record<string, string>>;
  weeklyHours: number | null;
  ownHourlyRate: number | null;
};
type MinimumWageMessage = { status: "needs-input" | "not-covered" | "unresolved" | "invalid"; title: string; message: string };
export type MinimumWageResult = MinimumWageMessage | {
  status: "matched";
  industry: MinimumWageIndustry;
  category: MinimumWageCategory;
  hourlyRate: number;
  monthlyAmount: number | null;
  annualAmount: number | null;
  comparison: null | { hourlyDifference: number; percentDifference: number; position: "below" | "equal" | "above" };
  notes: readonly string[];
};

function requireRate<T>(value: T | undefined, label: string): T {
  if (!value) throw new Error(`Mangler dokumentert minstelønnssats: ${label}`);
  return value;
}

const construction = requireRate(constructionMinimumWageRates.find((rate) => rate.status === "active"), "bygg");
const cleaning = requireRate(cleaningMinimumWageRates.find((rate) => rate.status === "active"), "renhold");
const hospitality = requireRate(restaurantMinimumWageRates.find((rate) => rate.status === "active"), "servering");
const agriculture = requireRate(agricultureMinimumWageRates.find((rate) => rate.status === "active"), "jordbruk");
const electrical = requireRate(electricianMinimumWageRates.find((rate) => rate.effectiveFrom <= MINIMUM_WAGE_VERIFIED_AT && (!rate.effectiveTo || rate.effectiveTo >= MINIMUM_WAGE_VERIFIED_AT)), "elektro");

// Nye bransjedata: vedtatte forskrifter, fastsatt 22.10.2026 og i kraft 06.11.2026.
// De åtte øvrige bransjene bruker de eksisterende datasettene over.
export const fishMinimumWage = {
  effectiveFrom: "2026-11-06", verifiedAt: MINIMUM_WAGE_VERIFIED_AT,
  skilledRate: 252.09, productionRate: 236.09, youthFactor: 0.8,
  sourceUrl: "https://www.arbeidstilsynet.no/regelverk/forskrifter/forskrift-om-delvis-allmenngjoring-av-tariffavtale-for-fiskeindustribedrifter/",
} as const;
export const shipyardMinimumWage = {
  effectiveFrom: "2026-11-06", verifiedAt: MINIMUM_WAGE_VERIFIED_AT,
  skilledRate: 232.55, specialistRate: 221.95, helperRate: 211.49,
  sourceUrl: "https://www.arbeidstilsynet.no/regelverk/forskrifter/forskrift-om-delvis-allmenngjoring-av-industrioverenskomstenvo-delen-for-skips--og-verftsindustrien2/",
} as const;

export const minimumWageIndustries: readonly MinimumWageIndustry[] = [
  {
    id: "automotive", label: "Bilbransjen", effectiveFrom: automotiveMinimumWage.effectiveFrom,
    verifiedAt: automotiveMinimumWage.verifiedAt, sourceUrl: automotiveSources.regulation,
    detailHref: "/minstelonn/minstelonn-bilbransjen",
    scopeNote: "Reparasjon, service, vedlikehold, lakkering, oppretting og lagerarbeid i bilbransjen. Bilhandel, ruteskift og bensinstasjoner er normalt unntatt. Forskriften har også unntak for bestemte tariffbundne bedrifter.",
    categories: automotiveCategories.map((category) => ({ id: category.key, label: category.label, hourlyRate: automotiveMinimumWage[category.key] })),
  },
  {
    id: "construction", label: "Bygg og anlegg", effectiveFrom: construction.effectiveFrom!,
    verifiedAt: construction.verifiedAt, sourceUrl: construction.sourceUrl,
    detailHref: "/minstelonn/minstelonn-bygg",
    scopeNote: "Bygningsarbeid på byggeplasser innenfor forskriftens fag og arbeidsoppgaver. Bransjenavnet alene avgjør ikke om arbeidet omfattes.",
    categories: [
      { id: "skilled", label: "Fagarbeider", hourlyRate: construction.skilledRate },
      { id: "unskilled-new", label: "Ufaglært med under ett års bransjeerfaring", hourlyRate: construction.unskilledNoExperienceRate },
      { id: "unskilled-experienced", label: "Ufaglært med minst ett års bransjeerfaring", hourlyRate: construction.unskilledOneYearRate },
      { id: "youth", label: "Under 18 år", hourlyRate: construction.under18Rate },
    ],
  },
  {
    id: "electrical", label: "Elektro", effectiveFrom: electrical.effectiveFrom,
    verifiedAt: electrical.verifiedAt, sourceUrl: electrical.sourceUrl,
    detailHref: "/minstelonn/minstelonn-elektriker",
    scopeNote: "Installasjon, montasje og vedlikehold av elektriske anlegg innenfor forskriften. Petroleumsvirksomhet til havs er unntatt. Arbeidstidskompensasjon og tillegg er ikke med her.",
    categories: [
      { id: "skilled", label: "Faglært som utfører fagarbeid", hourlyRate: electrical.skilledRate },
      { id: "other", label: "Andre arbeidstakere", hourlyRate: electrical.otherRate },
    ],
  },
  {
    id: "fish", label: "Fiskeindustrien", ...fishMinimumWage,
    scopeNote: "Arbeid i fiskeindustribedrifter som er beskrevet i forskriften, også tilhørende produksjon, lager og støttefunksjoner. Ungdomssatsen er 80 prosent; fra fylte 17 år og etter 12 uker i bedriften gjelder ordinær sats.",
    categories: [
      { id: "skilled", label: "Fagarbeider, ordinær sats", hourlyRate: fishMinimumWage.skilledRate },
      { id: "production", label: "Produksjonsarbeider, ordinær sats", hourlyRate: fishMinimumWage.productionRate },
      { id: "skilled-youth", label: "Fagarbeider, ungdomssats", hourlyRate: fishMinimumWage.skilledRate * fishMinimumWage.youthFactor, note: "80 % av fagarbeidersatsen. Beregningen beholder alle desimaler." },
      { id: "production-youth", label: "Produksjonsarbeider, ungdomssats", hourlyRate: fishMinimumWage.productionRate * fishMinimumWage.youthFactor, note: "80 % av produksjonsarbeidersatsen. Beregningen beholder alle desimaler." },
    ],
  },
  {
    id: "freight", label: "Godstransport", effectiveFrom: freightMinimumWage.effectiveFrom,
    verifiedAt: freightMinimumWage.verifiedAt, sourceUrl: freightSources.regulationText,
    detailHref: "/minstelonn/minstelonn-godstransport",
    scopeNote: "Godstransport på vei med tillatt totalvekt over 2,5 tonn. Transport av virksomhetens egne varer er unntatt. Diett, overtidsbetaling og garantier for flerdagsturer beregnes ikke her.",
    categories: [{ id: "ordinary", label: "Arbeidstaker innenfor forskriften", hourlyRate: freightMinimumWage.hourlyRate }],
  },
  {
    id: "agriculture", label: "Jordbruk og gartneri", effectiveFrom: agriculture.effectiveFrom,
    verifiedAt: MINIMUM_WAGE_VERIFIED_AT, sourceUrl: "https://www.arbeidstilsynet.no/regelverk/forskrifter/forskrift-om-allmenngjoring-av-tariffavtale-for-jordbruks--og-gartnerinaringene/",
    detailHref: "/minstelonn/minstelonn-jordbruk-gartneri",
    scopeNote: "Jordbruks- og gartneriarbeid, hagesenter, planteskole og tilhørende oppgaver innenfor forskriften. Satsene gjelder fra 16 til og med 70 år. Relevant dokumentert praksis skal medregnes.",
    categories: [
      { id: "seasonal-youth", label: "Ferie-/innhøstingshjelp under 18 år", hourlyRate: agriculture.seasonalUnder18Rate },
      { id: "seasonal-new", label: "Ferie-/innhøstingshjelp, til og med 12 uker", hourlyRate: agriculture.seasonalAdultUpTo12WeeksRate },
      { id: "seasonal-experienced", label: "Ferie-/innhøstingshjelp, over 12 uker til og med 6 måneder", hourlyRate: agriculture.seasonalAdultOver12WeeksRate },
      { id: "permanent-youth", label: "Fast ansatt under 18 år", hourlyRate: agriculture.permanentUnder18Rate },
      { id: "permanent", label: "Fast ansatt ufaglært / sesongarbeid over 6 måneder", hourlyRate: agriculture.permanentUnskilledRate },
      { id: "seasonal-youth-skilled", label: "Faglært ferie-/innhøstingshjelp under 18 år", hourlyRate: agriculture.seasonalUnder18Rate + agriculture.skilledSupplement },
      { id: "seasonal-new-skilled", label: "Faglært ferie-/innhøstingshjelp, til og med 12 uker", hourlyRate: agriculture.seasonalAdultUpTo12WeeksRate + agriculture.skilledSupplement },
      { id: "seasonal-experienced-skilled", label: "Faglært ferie-/innhøstingshjelp, over 12 uker til og med 6 måneder", hourlyRate: agriculture.seasonalAdultOver12WeeksRate + agriculture.skilledSupplement },
      { id: "permanent-youth-skilled", label: "Fast ansatt fagarbeider under 18 år", hourlyRate: agriculture.permanentUnder18Rate + agriculture.skilledSupplement },
      { id: "permanent-skilled", label: "Fast ansatt fagarbeider / sesongarbeid over 6 måneder", hourlyRate: agriculture.permanentUnskilledRate + agriculture.skilledSupplement },
    ],
  },
  {
    id: "hospitality", label: "Hotell og servering", effectiveFrom: hospitality.effectiveFrom!,
    verifiedAt: hospitality.verifiedAt, sourceUrl: hospitality.sourceUrl,
    detailHref: "/minstelonn/minstelonn-restaurant",
    scopeNote: "Overnatting, servering, catering og lignende virksomhet på land. Landforpleiningsavtalen og ansatte på FLT/LO-området er unntatt. Praksis må være opptjent etter fylte 18 år; enkeltstående tilkallingsvakter kan kreve særskilt vurdering.",
    categories: [
      { id: "under17", label: "Under 17 år", hourlyRate: hospitality.under17Rate },
      { id: "age17", label: "17 år", hourlyRate: hospitality.age17Rate },
      { id: "young-adult", label: "18–19 år før fire måneders praksis", hourlyRate: hospitality.age18Rate },
      { id: "adult", label: "Fra fylte 20 år / etter fire måneders praksis fra 18 år", hourlyRate: hospitality.adultRate },
    ],
  },
  {
    id: "coach", label: "Turbil og turbuss", effectiveFrom: coachMinimumWage.effectiveFrom,
    verifiedAt: coachMinimumWage.verifiedAt, sourceUrl: coachSources.regulationText,
    detailHref: "/minstelonn/minstelonn-turbil",
    scopeNote: "Persontransport med turvogn eller buss når transporten ikke krever konkurransetildelt løyve etter yrkestransportlova § 8. Drosje og konkurranseutsatt rutetransport omfattes ikke automatisk.",
    categories: [{ id: "ordinary", label: "Arbeidstaker innenfor turbilforskriften", hourlyRate: coachMinimumWage.hourlyRate }],
  },
  {
    id: "cleaning", label: "Renhold", effectiveFrom: cleaning.effectiveFrom!,
    verifiedAt: cleaning.verifiedAt, sourceUrl: cleaning.sourceUrl,
    detailHref: "/minstelonn/minstelonn-renholder",
    scopeNote: "Renhold utført av ansatte i private bedrifter som selger renholdstjenester. Renhold i egen virksomhet omfattes ikke automatisk. Forskriften har særskilte tariffunntak.",
    categories: [
      { id: "adult", label: "Fra fylte 18 år", hourlyRate: cleaning.adultRate },
      { id: "youth", label: "Under 18 år", hourlyRate: cleaning.under18Rate },
    ],
  },
  {
    id: "shipyard", label: "Skips- og verftsindustri", ...shipyardMinimumWage,
    scopeNote: "Produksjons-, montasje- og installasjonsarbeid i skips- og verftsindustrien. Spesialarbeidere må ha fylt 18 år og kunne utføre spesialarbeidet selvstendig. Skift-, arbeidstids- og overnattingstillegg er ikke med her.",
    categories: [
      { id: "skilled", label: "Fagarbeider", hourlyRate: shipyardMinimumWage.skilledRate },
      { id: "specialist", label: "Spesialarbeider fra fylte 18 år", hourlyRate: shipyardMinimumWage.specialistRate },
      { id: "helper", label: "Hjelpearbeider", hourlyRate: shipyardMinimumWage.helperRate },
    ],
  },
];

const yesNo = [{ value: "yes", label: "Ja" }, { value: "no", label: "Nei" }] as const;
const qualifications = [{ value: "skilled", label: "Faglært med relevant fagbrev" }, { value: "other", label: "Ufaglært / annet" }] as const;

export function getMinimumWageQuestions(industryId: MinimumWageInput["industryId"], age: number | null, answers: Readonly<Record<string, string>>): readonly MinimumWageQuestion[] {
  const industry = minimumWageIndustries.find((item) => item.id === industryId);
  if (!industry) return [];
  const questions: MinimumWageQuestion[] = [{
    id: "scope", label: "Omfattes arbeidet ditt av dette virkeområdet?", hint: industry.scopeNote,
    options: [...yesNo, { value: "unsure", label: "Usikker" }],
  }];
  if (answers.scope === "no" || answers.scope === "unsure" || age === null || !Number.isInteger(age)) return questions;
  if (industryId === "automotive" || industryId === "cleaning") {
    questions.push({ id: "tariff-exception", label: "Er arbeidsforholdet unntatt gjennom en tariffavtale?", hint: "Velg «Usikker» hvis du ikke kjenner avtalen. Se unntakene i forskriftens virkeområde.", options: [...yesNo, { value: "unsure", label: "Usikker" }] });
  }
  switch (industryId) {
    case "automotive":
      questions.push({ id: "qualification", label: "Hvilken kompetansegruppe tilhører du?", options: qualifications });
      if (answers.qualification === "skilled" || (answers.qualification === "other" && age >= 18)) questions.push({ id: "experience", label: "Har du minst ett års praksis i kompetansegruppen?", hint: "For fagarbeidere gjelder praksis etter at du ble faglært.", options: yesNo });
      break;
    case "construction":
      if (age >= 18) {
        questions.push({ id: "qualification", label: "Har du relevant fag- eller svennebrev?", options: qualifications });
        if (answers.qualification === "other") questions.push({ id: "experience", label: "Har du minst ett års bransjeerfaring?", options: yesNo });
      }
      break;
    case "electrical":
      questions.push({ id: "qualification", label: "Utfører du fagarbeid med relevant fagbrev?", options: qualifications });
      break;
    case "fish":
      questions.push({ id: "qualification", label: "Hvilken kompetansegruppe tilhører du?", options: [{ value: "skilled", label: "Fagarbeider med relevant fagbrev" }, { value: "production", label: "Produksjonsarbeider / tilhørende arbeid" }] });
      if (age === 17) questions.push({ id: "twelve-weeks", label: "Har du arbeidet minst 12 uker i bedriften?", hint: "Skoleungdom beholder opparbeidet lønnsansiennitet fra tidligere år i samme bransje.", options: yesNo });
      break;
    case "agriculture":
      if (age < 16 || age > 70) break;
      questions.push({ id: "employment", label: "Hvilken type arbeid har du?", options: [{ value: "permanent", label: "Fast ansatt" }, { value: "seasonal", label: "Ferie- og innhøstingshjelp" }] });
      if (answers.employment === "seasonal") questions.push({ id: "practice", label: "Hvor mye relevant dokumentert praksis har du?", hint: "Praksis fra gartneri, hagebruk og landbruk skal medregnes. Seks måneder er ikke det samme som 24 uker.", options: [{ value: "up-to-12-weeks", label: "Til og med 12 uker" }, { value: "over-12-weeks", label: "Over 12 uker, til og med 6 måneder" }, { value: "over-6-months", label: "Over 6 måneder" }] });
      questions.push({ id: "qualification", label: "Er du fagarbeider med relevant fagbrev?", options: qualifications });
      break;
    case "hospitality":
      if (age >= 18 && age < 20) questions.push({ id: "four-months", label: "Har du minst fire måneders relevant praksis etter fylte 18 år?", hint: "Heltid og deltid opptjener praksis på lik linje. Enkeltstående tilkallingsvakter over fire kalendermåneder er ikke automatisk tilstrekkelig.", options: [...yesNo, { value: "unsure", label: "Usikker på praksisen" }] });
      break;
    case "shipyard":
      questions.push({ id: "qualification", label: "Hvilken kompetansegruppe tilhører du?", hint: "Spesialarbeider er en egen kategori og krever selvstendig arbeid med utstyr, maskiner eller annet spesialarbeid.", options: [{ value: "skilled", label: "Fagarbeider med relevant fagbrev" }, { value: "specialist", label: "Spesialarbeider" }, { value: "helper", label: "Hjelpearbeider" }] });
      break;
  }
  return questions;
}

export function parseMinimumWageNumber(text: string): number | null {
  const normalized = text.trim().replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (!normalized) return null;
  return /^\d+(?:\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN;
}

function message(status: MinimumWageMessage["status"], title: string, text: string): MinimumWageMessage {
  return { status, title, message: text };
}

export function calculateMinimumWage(input: MinimumWageInput): MinimumWageResult {
  const { age, answers, ownHourlyRate, weeklyHours } = input;
  if (input.industryId === "other") return message("not-covered", "Ingen generell lovfestet minstelønn", "I andre bransjer avtales lønnen i arbeidsavtale eller tariffavtale. Butikkens tariffsatser er et eget avtalegrunnlag og er ikke med i denne kalkulatoren.");
  const industry = minimumWageIndustries.find((item) => item.id === input.industryId);
  if (!industry) return message("needs-input", "Finn minstesatsen din", "Velg bransje og alder. Deretter viser vi spørsmålene som gjelder for arbeidet ditt.");
  if (input.employmentStatus !== "ordinary") return message("not-covered", "Egne vilkår gjelder", "Lærlinger og personer på arbeidsmarkedstiltak er unntatt fra disse allmenngjøringsforskriftene. Se lærekontrakten, eventuell tariffavtale eller vilkårene for tiltaket.");
  if (age === null) return message("needs-input", "Hvor gammel er du?", "Velg eller skriv inn alderen din for å finne riktig kategori.");
  if (!Number.isInteger(age) || age < 13 || age > 100) return message("invalid", "Kontroller alderen", "Skriv inn en alder i hele år mellom 13 og 100. Kalkulatoren vurderer lønnssatsen, ikke om arbeidet er tillatt for alderen din.");
  if (weeklyHours !== null && (!Number.isFinite(weeklyHours) || weeklyHours <= 0 || weeklyHours > 168)) return message("invalid", "Kontroller arbeidstiden", "Timer per uke må være et positivt tall, maksimalt 168. Bruk ordinær avtalt arbeidstid uten overtid.");
  if (ownHourlyRate !== null && (!Number.isFinite(ownHourlyRate) || ownHourlyRate < 0)) return message("invalid", "Kontroller timelønnen", "Skriv inn en gyldig timelønn på null kroner eller mer, eller la feltet stå tomt.");
  if (answers.scope === "no") return message("not-covered", "Dette virkeområdet passer ikke", "Den valgte forskriften kan ikke brukes på arbeidet du har beskrevet. Velg en annen bransje eller avklar hvilken avtale som gjelder.");
  if (answers.scope === "unsure" || ((industry.id === "automotive" || industry.id === "cleaning") && answers["tariff-exception"] === "unsure")) return message("unresolved", "Avklar virkeområdet først", "Vi kan ikke fastslå en minstesats før det er avklart om arbeidsforholdet omfattes. Les forskriften eller spør arbeidsgiver, tillitsvalgt eller Arbeidstilsynet.");
  if (answers["tariff-exception"] === "yes" && (industry.id === "automotive" || industry.id === "cleaning")) return message("not-covered", "Tariffunntaket må vurderes", "Du har oppgitt at arbeidsforholdet er unntatt gjennom en tariffavtale. Sjekk den avtalens lønnsbestemmelser; denne kalkulatoren beregner bare allmenngjorte satser.");
  if (industry.id === "agriculture" && (age < 16 || age > 70)) return message("not-covered", "Ingen sats for denne alderen i forskriften", "Jordbruks- og gartneriforskriftens satser gjelder ikke under 16 år eller over 70 år. Lønnen må avtales etter bestemmelsen i forskriften.");
  if (industry.id === "hospitality" && age >= 18 && age < 20 && answers["four-months"] === "unsure") return message("unresolved", "Praksisperioden må avklares", "Fire kalendermåneder med enkelte tilkallingsvakter er ikke nødvendigvis fire måneders opptjent praksis. Avklar praksisen før du velger minstesats.");
  for (const question of getMinimumWageQuestions(industry.id, age, answers)) {
    if (!question.options.some((option) => option.value === answers[question.id])) return message("needs-input", "Vi trenger litt mer informasjon", question.label);
  }
  let categoryId: string;
  switch (industry.id) {
    case "automotive":
      if (answers.qualification === "other" && age < 18) return message("unresolved", "Ingen egen sats for hjelpearbeider under 18 år", "Forskriften angir hjelpearbeidersatser fra fylte 18 år. Vi bruker derfor ikke voksensatsen automatisk. Avklar lønnsgrunnlaget med arbeidsgiver eller Arbeidstilsynet.");
      categoryId = answers.qualification === "skilled" ? (answers.experience === "yes" ? "skilledOneYear" : "newlyQualifiedSkilled") : (answers.experience === "yes" ? "helperOneYear" : "helper18Plus");
      break;
    case "construction": categoryId = age < 18 ? "youth" : answers.qualification === "skilled" ? "skilled" : answers.experience === "yes" ? "unskilled-experienced" : "unskilled-new"; break;
    case "electrical": categoryId = answers.qualification === "skilled" ? "skilled" : "other"; break;
    case "fish": categoryId = answers.qualification + (age < 18 && !(age === 17 && answers["twelve-weeks"] === "yes") ? "-youth" : ""); break;
    case "freight": case "coach": categoryId = "ordinary"; break;
    case "agriculture": {
      if (answers.employment === "permanent") categoryId = age < 18 ? "permanent-youth" : "permanent";
      else if (age < 18) categoryId = answers.practice === "over-6-months" ? "permanent-youth" : "seasonal-youth";
      else categoryId = answers.practice === "over-6-months" ? "permanent" : answers.practice === "over-12-weeks" ? "seasonal-experienced" : "seasonal-new";
      if (answers.qualification === "skilled") categoryId += "-skilled";
      break;
    }
    case "hospitality": categoryId = age < 17 ? "under17" : age === 17 ? "age17" : age >= 20 || answers["four-months"] === "yes" ? "adult" : "young-adult"; break;
    case "cleaning": categoryId = age < 18 ? "youth" : "adult"; break;
    case "shipyard":
      if (answers.qualification === "specialist" && age < 18) return message("not-covered", "Spesialarbeider krever fylte 18 år", "Den valgte kategorien kan ikke brukes for denne alderen. Velg gruppen som faktisk beskriver arbeidet; vi endrer ikke kompetansegruppen automatisk.");
      categoryId = answers.qualification;
      break;
  }
  const category = industry.categories.find((item) => item.id === categoryId);
  if (!category) return message("unresolved", "Fant ikke en dokumentert sats", "Denne kombinasjonen har ikke et beregnbart resultat. Kontroller svarene og forskriftens virkeområde.");
  const annualAmount = weeklyHours === null ? null : category.hourlyRate * weeklyHours * 52;
  const difference = ownHourlyRate === null ? null : ownHourlyRate - category.hourlyRate;
  const equal = difference !== null && Math.abs(difference) < 1e-9;
  return {
    status: "matched", industry, category, hourlyRate: category.hourlyRate,
    monthlyAmount: annualAmount === null ? null : annualAmount / 12, annualAmount,
    comparison: difference === null ? null : { hourlyDifference: equal ? 0 : difference, percentDifference: equal ? 0 : difference / category.hourlyRate * 100, position: equal ? "equal" : difference < 0 ? "below" : "above" },
    notes: [industry.scopeNote, ...(category.note ? [category.note] : []), "Resultatet gjelder ordinær grunnsats. Skift, natt, overtid og andre tillegg kan komme i tillegg. Sammenligningen alene avgjør ikke om det samlede lønnsoppgjøret er lovlig."],
  };
}
