"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  calculateMinimumWage, getMinimumWageQuestions, minimumWageIndustries,
  MINIMUM_WAGE_OVERVIEW_URL, parseMinimumWageNumber,
  type MinimumWageIndustryId, type MinimumWageInput, type MinimumWageResult,
} from "@/lib/minimum-wage-calculator";

const hourlyNumber = new Intl.NumberFormat("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
const wholeNumber = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 0 });
const percentNumber = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 3 });
const money = (value: number) => `${hourlyNumber.format(value)} kr`;
const wholeMoney = (value: number) => `${wholeNumber.format(value)} kr`;
const date = (value: string) => new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Oslo" }).format(new Date(`${value}T12:00:00Z`));
const inputClass = "mt-2 min-h-11 w-full rounded-[7px] border border-slate-300 bg-white px-3 py-2 text-base tabular-nums text-slate-950 outline-none focus:border-[#14532d] focus:ring-2 focus:ring-[#14532d]/15";

export function MinimumWageCalculator() {
  const [industryId, setIndustryId] = useState<MinimumWageInput["industryId"]>(null);
  const [ageText, setAgeText] = useState("");
  const [hoursText, setHoursText] = useState("37,5");
  const [ownRateText, setOwnRateText] = useState("");
  const [employmentStatus, setEmploymentStatus] = useState<MinimumWageInput["employmentStatus"]>("ordinary");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const age = parseMinimumWageNumber(ageText);
  const weeklyHours = parseMinimumWageNumber(hoursText);
  const ownHourlyRate = parseMinimumWageNumber(ownRateText);
  const industry = minimumWageIndustries.find((item) => item.id === industryId);
  const questions = getMinimumWageQuestions(industryId, age, answers);
  const result = calculateMinimumWage({ industryId, age, weeklyHours, ownHourlyRate, employmentStatus, answers });

  function changeIndustry(value: MinimumWageIndustryId | "other") {
    if (industryId === value) return;
    setIndustryId(value);
    setAnswers({});
  }

  function changeAnswer(id: string, value: string) {
    setAnswers((previous) => {
      const next = { ...previous, [id]: value };
      if (id === "qualification") delete next.experience;
      if (id === "employment") delete next.practice;
      return next;
    });
  }

  return (
    <section data-calculator-id="minstelonn-kalkulator" className="grid gap-5">
      <div className="grid overflow-hidden rounded-[14px] border border-slate-200 bg-white shadow-[0_16px_45px_rgba(15,23,42,0.07)] lg:grid-cols-[1.08fr_1fr] lg:overflow-visible">
        <section aria-labelledby="minimum-wage-options" className="min-w-0 p-5 sm:p-7 lg:p-8">
          <h2 id="minimum-wage-options" className="sr-only">Finn minstelønn for ditt arbeid</h2>
          <div className="grid gap-6">
            <ChoiceGroup legend="1. Hvor jobber du?">
              <div className="grid grid-cols-2 gap-2.5">
                {minimumWageIndustries.map((item) => <OptionCard key={item.id} name="minimum-wage-industry" value={item.id} label={item.label} selected={industryId === item.id} onChange={() => changeIndustry(item.id)} icon={item.id} />)}
                <OptionCard name="minimum-wage-industry" value="other" label="Annen bransje" selected={industryId === "other"} onChange={() => changeIndustry("other")} icon="other" />
              </div>
            </ChoiceGroup>

            <ChoiceGroup legend="2. Hvor gammel er du?">
              <div role="group" aria-label="Velg alder raskt" className="grid grid-cols-4 gap-2">
                {[16, 17, 18, 20].map((value) => <button key={value} type="button" aria-pressed={age === value} onClick={() => setAgeText(String(value))} className={`min-h-11 rounded-[7px] border px-2 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d] ${age === value ? "border-[#14532d] bg-[#14532d] text-white" : "border-slate-200 text-slate-800 hover:bg-slate-50"}`}>{value} år</button>)}
              </div>
              <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="minimum-wage-age">Alder i hele år</label>
              <input id="minimum-wage-age" className={`${inputClass} max-w-36`} inputMode="numeric" type="text" value={ageText} placeholder="Skriv alder" onChange={(event) => setAgeText(event.target.value)} aria-describedby="minimum-wage-age-help" autoComplete="off" />
              <p id="minimum-wage-age-help" className="mt-2 text-xs leading-5 text-slate-500">Minstesatsen kan avhenge av alder. Det finnes ingen felles ungdomssats i Norge.</p>
            </ChoiceGroup>

            {industry && <ChoiceGroup legend="3. Arbeidsforhold og kvalifikasjoner">
              <label htmlFor="minimum-wage-employment" className="text-sm font-medium text-slate-700">Arbeidsforhold</label>
              <select id="minimum-wage-employment" className={inputClass} value={employmentStatus} onChange={(event) => setEmploymentStatus(event.target.value as MinimumWageInput["employmentStatus"])}>
                <option value="ordinary">Ordinær arbeidstaker</option><option value="apprentice">Lærling</option><option value="labour-market-measure">Deltaker i arbeidsmarkedstiltak</option>
              </select>
              {employmentStatus === "ordinary" && <div className="mt-5 grid gap-5">{questions.map((question) => <fieldset key={question.id}>
                <legend className="text-sm font-semibold text-slate-950">{question.label}</legend>
                {question.hint && <p id={`minimum-wage-${question.id}-hint`} className="mt-2 text-xs leading-5 text-slate-500">{question.hint} {question.id === "scope" || question.id === "tariff-exception" ? <a href={industry.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#14532d] underline underline-offset-2">Les forskriften ↗</a> : null}</p>}
                <div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option) => <OptionCard key={option.value} name={`minimum-wage-${question.id}`} value={option.value} label={option.label} selected={answers[question.id] === option.value} onChange={() => changeAnswer(question.id, option.value)} describedBy={question.hint ? `minimum-wage-${question.id}-hint` : undefined} />)}</div>
              </fieldset>)}</div>}
            </ChoiceGroup>}

            <ChoiceGroup legend={`${industry ? "4" : "3"}. Arbeidstid og egen lønn`}>
              <label htmlFor="minimum-wage-hours" className="block text-sm font-medium text-slate-700">Timer per uke</label>
              <input id="minimum-wage-hours" className={`${inputClass} max-w-36`} inputMode="decimal" type="text" value={hoursText} onChange={(event) => setHoursText(event.target.value)} aria-describedby="minimum-wage-hours-help" autoComplete="off" />
              <p id="minimum-wage-hours-help" className="mt-2 text-xs leading-5 text-slate-500">Ordinære uketimer brukes bare til omregning. Tilpass tallet hvis du jobber deltid.</p>
              <label htmlFor="minimum-wage-own-rate" className="mt-5 block text-sm font-medium text-slate-700">Din ordinære timelønn før skatt <span className="font-normal text-slate-500">(valgfritt)</span></label>
              <div className="relative max-w-64"><input id="minimum-wage-own-rate" className={`${inputClass} pr-12`} type="text" inputMode="decimal" value={ownRateText} onChange={(event) => setOwnRateText(event.target.value)} placeholder="For eksempel 250,00" aria-describedby="minimum-wage-own-rate-help" autoComplete="off" /><span aria-hidden="true" className="absolute bottom-3 right-3 text-sm text-slate-500">kr</span></div>
              <p id="minimum-wage-own-rate-help" className="mt-2 text-xs leading-5 text-slate-500">Oppgi grunnlønn uten overtid, skift- og nattillegg. Vi viser forskjellen fra valgt minstesats.</p>
            </ChoiceGroup>
          </div>
        </section>

        <aside aria-label="Resultat av minstelønnsberegningen" className="min-w-0 border-t border-slate-200 lg:border-l lg:border-t-0">
          <div className="lg:sticky lg:top-6">
            <div aria-live="polite" aria-atomic="true" className="relative bg-[linear-gradient(145deg,#174f32_0%,#0e3f27_100%)] p-6 text-white sm:p-8 lg:rounded-tr-[13px]">
              <span aria-hidden="true" className="absolute -left-5 top-16 hidden h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#e95d0f] shadow-lg lg:flex"><WageIcon name="arrow" /></span>
              <ResultContent result={result} weeklyHours={weeklyHours} />
            </div>
            {result.status === "matched" && <Comparison result={result} />}
            <div className="p-6 sm:p-8">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#184d31]"><WageIcon name="shield" />Dokumenterte minstesatser</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">Velg bransje, alder og kategorien som passer arbeidsoppgavene dine. Resultatet gjelder når arbeidsforholdet omfattes av forskriften.</p>
              <Link href={industry?.detailHref ?? "/minstelonn"} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#14532d] underline decoration-[#b0c9b7] underline-offset-4">{industry?.detailHref ? "Les mer om bransjens minstelønn" : "Les om minstelønn i Norge"}<span aria-hidden="true">→</span></Link>
              {industryId === "other" && <Link href="/minstelonn/minstelonn-butikkmedarbeider" className="mt-2 block text-sm font-semibold text-[#14532d] underline underline-offset-4">Se avtalebaserte tariffsatser for butikk</Link>}
            </div>
          </div>
        </aside>
      </div>

      {industry && <section aria-labelledby="minimum-wage-rates" className="min-w-0 overflow-hidden rounded-[14px] border border-slate-200 bg-white shadow-[0_12px_36px_rgba(15,23,42,0.05)]">
        <div className="p-5 sm:p-6"><h2 id="minimum-wage-rates" className="text-xl font-bold tracking-[-0.025em] text-slate-950">Minstesatser for {industry.label.toLocaleLowerCase("nb-NO")}</h2><p className="mt-2 text-sm text-slate-500">Gjeldende fra {date(industry.effectiveFrom)}. Valgt kategori er fremhevet.</p></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Ordinære minstesatser per time for {industry.label}</caption><thead className="border-y border-slate-200 bg-slate-50"><tr><th scope="col" className="px-5 py-3 font-semibold sm:px-6">Kategori</th><th scope="col" className="px-5 py-3 text-right font-semibold sm:px-6">Kr/time</th></tr></thead><tbody className="divide-y divide-slate-100">{industry.categories.map((category) => {
          const selected = result.status === "matched" && category.id === result.category.id;
          return <tr key={category.id} className={selected ? "bg-[#eff8f1]" : ""}><th scope="row" className="px-5 py-4 font-medium text-slate-700 sm:px-6"><span>{category.label}</span>{selected && <span className="ml-2 inline-block rounded bg-[#14532d] px-2 py-0.5 text-xs font-semibold text-white">Valgt</span>}{category.note && <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">{category.note}</span>}</th><td className="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-[#14532d] sm:px-6">{money(category.hourlyRate)}</td></tr>;
        })}</tbody></table></div>
        <p className="border-t border-slate-200 px-5 py-4 text-xs leading-5 text-slate-500 sm:px-6">Kilde: <a href={industry.sourceUrl} className="font-semibold text-[#14532d] underline underline-offset-2">Arbeidstilsynets forskrift</a>. Sist kontrollert {date(industry.verifiedAt)}.</p>
      </section>}
      <MethodAndSources />
      <MinimumWageFaq />
    </section>
  );
}

function ResultContent({ result, weeklyHours }: { result: MinimumWageResult; weeklyHours: number | null }) {
  if (result.status !== "matched") return <>
    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-[#f97316]"><WageIcon name="wallet" /></span>
    <p className="mt-6 text-xs font-bold uppercase tracking-[0.1em] text-emerald-100">Minstelønnskalkulator</p>
    <h2 className="mt-3 text-2xl font-semibold tracking-tight">{result.title}</h2><p className="mt-4 text-sm leading-7 text-emerald-50">{result.message}</p>
  </>;
  return <>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.1em] text-emerald-100">Minste ordinære timelønn</p><p className="mt-3 text-[clamp(2.7rem,5vw,4.25rem)] font-bold leading-none tracking-[-0.04em] tabular-nums">{hourlyNumber.format(result.hourlyRate)}<span className="ml-2 text-lg font-medium text-emerald-100">kr</span></p><p className="mt-2 text-sm text-emerald-100">per time, før skatt</p></div><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#f97316]"><WageIcon name="wallet" /></span></div>
    <div className="mt-6 border-t border-white/20 pt-5"><p className="font-semibold">{result.industry.label}</p><p className="mt-2 text-sm leading-6 text-emerald-50">{result.category.label}</p><p className="mt-3 text-xs text-emerald-100">Gjeldende fra {date(result.industry.effectiveFrom)}</p></div>
    {result.monthlyAmount !== null && result.annualAmount !== null ? <><dl className="mt-5 grid gap-4 rounded-[7px] bg-white/8 p-4 sm:grid-cols-2"><div><dt className="text-xs text-emerald-100">Omregnet per måned</dt><dd className="mt-2 text-xl font-semibold tabular-nums">{wholeMoney(result.monthlyAmount)}</dd></div><div><dt className="text-xs text-emerald-100">Omregnet per år</dt><dd className="mt-2 text-xl font-semibold tabular-nums">{wholeMoney(result.annualAmount)}</dd></div></dl><p className="mt-3 text-xs leading-5 text-emerald-100">Teoretisk omregning med {weeklyHours?.toLocaleString("nb-NO")} timer per uke og 52 like uker, før ferie og tillegg. Beløpene er ikke en beregning av faktisk årsutbetaling.</p></> : <p className="mt-5 text-sm text-emerald-100">Oppgi timer per uke for å se omregnet måneds- og årsbeløp.</p>}
    <p className="mt-5 rounded-[7px] bg-white/8 p-4 text-xs leading-6 text-emerald-50">{result.notes.join(" ")}</p>
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-emerald-100"><a href={result.industry.sourceUrl} className="font-semibold text-white underline decoration-white/40 underline-offset-4">Se forskriften hos Arbeidstilsynet ↗</a><span>Kontrollert {date(result.industry.verifiedAt)}</span></div>
  </>;
}

function Comparison({ result }: { result: Extract<MinimumWageResult, { status: "matched" }> }) {
  const comparison = result.comparison;
  return <section aria-live="polite" aria-atomic="true" className="border-t border-emerald-900/10 bg-[linear-gradient(90deg,#eff8f1,#e5f3e8)] p-6 sm:px-8">
    <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#184d31]">Sjekk din timelønn</p>
    {comparison ? <><p className="mt-2 text-xl font-semibold text-slate-950">{comparison.position === "equal" ? "På valgt minstesats" : `${money(Math.abs(comparison.hourlyDifference))} ${comparison.position === "below" ? "under" : "over"} valgt minstesats`}</p><p className="mt-2 text-sm leading-6 text-slate-700">{comparison.position === "equal" ? "Din oppgitte timelønn er lik den valgte grunnsatsen." : `Forskjellen er ${percentNumber.format(Math.abs(comparison.percentDifference))} prosent per time.`} Kontroller at kategori og virkeområde passer. Andre lønnselementer og vilkår må vurderes separat.</p></> : <p className="mt-2 text-sm leading-6 text-slate-700">Legg inn din ordinære timelønn for å se forskjellen i kroner og prosent.</p>}
  </section>;
}

function ChoiceGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return <fieldset className="min-w-0 border-b border-slate-200 pb-6 last:border-0 last:pb-0"><legend className="mb-3 text-sm font-bold text-slate-950">{legend}</legend>{children}</fieldset>;
}

function OptionCard({ name, value, label, selected, onChange, icon, describedBy }: { name: string; value: string; label: string; selected: boolean; onChange: () => void; icon?: string; describedBy?: string }) {
  return <label className={`relative flex min-h-14 min-w-0 cursor-pointer items-center gap-2 rounded-[7px] border px-3 py-2.5 pr-8 text-sm font-medium transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#14532d] ${selected ? "border-[#2f6c49] bg-[#f3f8f4] text-slate-950 shadow-[inset_0_0_0_1px_rgba(20,83,45,0.08)]" : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50"}`}>
    <input className="sr-only" type="radio" name={name} value={value} checked={selected} onChange={onChange} aria-describedby={describedBy} />{icon && <span className="hidden shrink-0 text-[#14532d] min-[380px]:block"><WageIcon name={icon} /></span>}<span className="break-words leading-5">{label}</span>{selected && <span aria-hidden="true" className="absolute right-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#14532d] text-white"><svg className="h-3 w-3" fill="none" viewBox="0 0 12 12"><path d="m2.5 6 2 2 5-5" stroke="currentColor" strokeWidth="1.8" /></svg></span>}
  </label>;
}

function WageIcon({ name }: { name: string }) {
  return <svg aria-hidden="true" className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {name === "wallet" ? <><path d="M4 6h15v15H4a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h12" /><path d="M15 11h7v5h-7a2.5 2.5 0 0 1 0-5Z" /></> : name === "arrow" ? <path d="M5 12h14m-5-5 5 5-5 5" /> : name === "shield" ? <><path d="m12 3-8 3v6c0 4 3 7 8 9 5-2 8-5 8-9V6Z" /><path d="m8 12 3 3 5-6" /></> : name === "electrical" ? <path d="m13 2-8 12h6l-1 8 9-13h-6Z" /> : name === "agriculture" ? <><path d="M12 21V10M12 15C4 16 3 9 3 6c7-1 10 2 9 9ZM12 11c-1-7 4-9 9-9 0 6-3 10-9 9Z" /></> : name === "fish" ? <><path d="M18 12c-6-9-12-5-15 0 3 5 9 9 15 0Zm0 0 4-5v10Z" /><circle cx="8" cy="11" r=".5" /></> : name === "freight" || name === "coach" || name === "automotive" ? <><path d="M3 6h12v12H3zM15 10h4l3 4v4h-7" /><circle cx="7" cy="19" r="2" /><circle cx="18" cy="19" r="2" /></> : name === "hospitality" ? <><path d="M4 3v7c0 3 6 3 6 0V3M7 3v19M19 3c-4 3-4 10 0 10V3Zm0 10v9" /></> : name === "cleaning" ? <><path d="m15 3-5 11M6 13l7 3-3 6-9-4ZM5 16l-1 3M9 18l-1 3" /></> : name === "shipyard" ? <><path d="M2 14h20l-4 6H7ZM7 14V7h10v7M12 7V3M2 22c2-2 4 2 6 0s4 2 6 0 4 2 8 0" /></> : <><path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7" /></>}
  </svg>;
}

function MethodAndSources() {
  return <section className="grid gap-6 rounded-[14px] border border-slate-200 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-7 lg:grid-cols-2">
    <div><h2 className="text-lg font-bold text-slate-950">Slik beregnes lønnen</h2><p className="mt-3 text-sm leading-7 text-slate-600">Vi bruker ordinære grunnsatser fra allmenngjøringsforskriftene. Alders-, kompetanse- og praksisvilkår bestemmer kategorien. Skatt, feriepenger, skift, natt og overtid beregnes ikke.</p><p className="mt-3 text-sm leading-7 text-slate-600">Årsbeløp = timesats × uketimer × 52. Månedsbeløp = årsbeløp ÷ 12. Avvik i prosent = forskjell i timesats ÷ minstesats × 100. Utregningene bruker uavrundede beløp.</p></div>
    <div className="lg:border-l lg:border-slate-200 lg:pl-7"><h2 className="text-lg font-bold text-slate-950">Kilder og grunnlag</h2><p className="mt-3 text-sm leading-7 text-slate-600">Kalkulatoren omfatter de ti bransjene med lovfestet minstelønn. Forskriftens virkeområde avgjør om satsen gjelder. Tariffavtale eller arbeidsavtale kan gi andre og bedre vilkår.</p><a href={MINIMUM_WAGE_OVERVIEW_URL} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[#14532d] underline underline-offset-4">Arbeidstilsynet – minstelønn og alle forskriftene ↗</a><p className="mt-2 text-xs leading-5 text-slate-500">Kilde og kontrolldato for valgt bransje vises i resultatet og satstabellen. Opplysningene du skriver inn, brukes til beregning i nettleseren.</p></div>
  </section>;
}

function MinimumWageFaq() {
  const faqs = [
    ["Har Norge en generell minstelønn?", "Norge har ingen generell lovfestet minstelønn. I ti bransjer er bestemte lønns- og arbeidsvilkår gjort bindende gjennom allmenngjøringsforskrifter. Andre arbeidsforhold kan ha minstesatser gjennom tariffavtale."],
    ["Hva er minstelønnen for en 16-åring?", "Det avhenger av bransjen og arbeidsoppgavene. Enkelte bransjer har en sats under 18 år, mens andre bruker andre aldersgrenser eller ikke angir en egen ungdomssats. Velg bransje og 16 år for å undersøke reglene."],
    ["Hva er minstelønnen for en 17-åring?", "Noen bransjer har en egen 17-årssats, andre bruker satsen under 18 år. I fiskeindustrien kan praksis i bedriften også påvirke hvilken sats en 17-åring skal ha. Kalkulatoren spør om vilkårene som er relevante."],
    ["Får jeg alltid voksensats når jeg fyller 18 år?", "Nei. Reglene varierer. I hotell og servering har opptjent praksis betydning for 18- og 19-åringer. I andre bransjer kan fagbrev og erfaring påvirke minstesatsen."],
    ["Betyr et avvik at lønnen min er ulovlig?", "Et avvik viser forskjellen mellom oppgitt ordinær timelønn og valgt grunnsats. Det samlede lønnsoppgjøret må vurderes ut fra arbeidsoppgaver, virkeområde, lønnselementer og avtaler. Avklar grunnlaget med arbeidsgiver, tillitsvalgt eller Arbeidstilsynet."],
    ["Er minstelønn det samme som vanlig lønn i yrket?", "Minstelønn er en nedre sats for arbeid som omfattes av forskriften. Median og gjennomsnitt beskriver lønnsnivået i en gruppe. Se yrkessidene og lønnssjekken for å sammenligne med markedet."],
  ];
  return <section className="rounded-[14px] border border-slate-200 bg-white p-5 sm:p-7"><h2 className="text-xl font-bold tracking-tight text-slate-950">Spørsmål om minstelønn i Norge</h2><div className="mt-4 divide-y divide-slate-200">{faqs.map(([question, answer]) => <details key={question} className="group py-4"><summary className="min-h-7 cursor-pointer text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532d]">{question}</summary><p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{answer}</p></details>)}</div></section>;
}
