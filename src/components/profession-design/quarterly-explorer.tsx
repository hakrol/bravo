"use client";

import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { formatSalaryDecimal, formatStatisticsPeriod } from "@/lib/profession-design";
import type { GenderKey, LaborMarketData, PurchasingPowerData, PurchasingPowerSummary, QuarterlyDesignPoint } from "@/lib/profession-design-sections";
import { QuarterlyChart, quarterPosition } from "./quarterly-chart";
import type { QuarterlyMetric } from "./quarterly-chart";
import { SegmentedControl } from "./segmented-control";
import styles from "./quarterly.module.css";
import base from "./profession-design.module.css";

const periodOptions = [{ value: "4", label: "1 år" }, { value: "20", label: "5 år" }, { value: "40", label: "10 år" }] as const;
const genderOptions = [{ value: "all", label: "Alle" }, { value: "women", label: "Kvinner" }, { value: "men", label: "Menn" }] as const;
const metricOptions = [{ value: "workers", label: "Arbeidstakere" }, { value: "age", label: "Snittalder" }, { value: "hours", label: "Avtalt arbeidstid" }] as const;
const decimalFormat = { minimumFractionDigits: 1, maximumFractionDigits: 1 } satisfies Intl.NumberFormatOptions;
const signedDecimalFormat = { ...decimalFormat, signDisplay: "exceptZero" } satisfies Intl.NumberFormatOptions;
type LaborMetric = (typeof metricOptions)[number]["value"];
type Period = (typeof periodOptions)[number]["value"];

function inPeriod(points: QuarterlyDesignPoint[], period: Period) {
  const latest = points.at(-1);
  return latest ? points.filter((point) => quarterPosition(point.periodCode) > quarterPosition(latest.periodCode) - Number(period)) : [];
}

function powerPeriod(summary: PurchasingPowerSummary | undefined) {
  return summary ? `${formatStatisticsPeriod(summary.startPeriodCode)}–${formatStatisticsPeriod(summary.endPeriodCode)}` : "Ingen tilgjengelig periode";
}

function powerTone(value: number | null | undefined) {
  return value == null || value === 0 ? base.neutral : value > 0 ? base.positive : base.negative;
}

export function PurchasingPowerExplorer({ data, occupationLabel }: { data: PurchasingPowerData; occupationLabel: string }) {
  const [period, setPeriod] = useState<Period>("20");
  const [gender, setGender] = useState<GenderKey>("all");
  const visible = inPeriod(data.points, period);
  const summaryValue = (summary: PurchasingPowerSummary | undefined) => summary ? gender === "all" ? summary.value : summary[gender] : null;
  const oneYear = data.summaries.find((summary) => summary.years === 1);
  const value = summaryValue(oneYear);
  const subject = gender === "women" ? `kvinner i yrkesgruppen ${occupationLabel}` : gender === "men" ? `menn i yrkesgruppen ${occupationLabel}` : occupationLabel;
  const genderLabel = genderOptions.find((option) => option.value === gender)!.label;
  const intro = value == null ? `Kjøpekraften blant ${subject} siste år er ikke tilgjengelig i statistikken.`
    : value === 0 ? `Kjøpekraften blant ${subject} er uendret det siste året.`
      : `Kjøpekraften blant ${subject} har ${value > 0 ? "økt" : "falt"} med ${formatSalaryDecimal(Math.abs(value))} % det siste året, målt med median månedslønn justert for prisvekst.`;
  return <div className={styles.explorer} data-purchasing-power-gender={gender}>
    <div className={styles.powerHeading}>
      <p className={base.sectionIntro}>{intro}</p>
      <SegmentedControl label="Kjønn i kjøpekraft" value={gender} options={genderOptions} onChange={setGender} variant="gender" />
    </div>
    <div className={styles.layout}>
      <div className={styles.insight}>
        <div aria-live="polite" aria-atomic="true">
          <p className={`${styles.value} ${powerTone(value)}`} data-power-value="1">{value == null ? "—" : <AnimatedNumber value={value} format={signedDecimalFormat} suffix=" %" />}</p>
          <p className={styles.valueLabel}>{value == null ? "Kjøpekraft siste år: ikke tilgjengelig" : value > 0 ? "Økt kjøpekraft siste år" : value < 0 ? "Redusert kjøpekraft siste år" : "Uendret kjøpekraft siste år"}</p>
          <p className={styles.periodLabel}>{powerPeriod(oneYear)}</p>
          <dl className={styles.powerSummaries}>
            {([5, 10] as const).map((years) => {
              const summary = data.summaries.find((item) => item.years === years);
              const total = summaryValue(summary);
              return <div key={years} data-power-years={years}>
                <dt>Samlet siste {years} år</dt>
                <dd>
                  <strong data-power-value={years} className={`${total == null ? styles.powerUnavailable : styles.powerSummaryValue} ${powerTone(total)}`}>{total == null ? "Ikke tilgjengelig" : <AnimatedNumber value={total} format={signedDecimalFormat} suffix=" %" />}</strong>
                  <span className={styles.powerSummaryPeriod}>{powerPeriod(summary)}</span>
                </dd>
              </div>;
            })}
          </dl>
        </div>
        <p className={styles.description}>Samlet endring i medianlønnens kjøpekraft blant {subject}, målt mot samme kvartal ett, fem og ti år tilbake.</p>
      </div>
      <div className={styles.plotArea}>
        <div className={styles.controls}>
          <span className={styles.controlsLabel}>Endring mot samme kvartal året før</span>
          <SegmentedControl label="Periode for kjøpekraft" value={period} options={periodOptions} onChange={setPeriod} />
        </div>
        <QuarterlyChart points={visible.map((point) => ({
          periodCode: point.periodCode, value: point[gender],
          nominal: gender === "all" ? point.nominal : gender === "women" ? point.nominalWomen : point.nominalMen,
          inflation: gender === "all" ? point.inflation : gender === "women" ? point.inflationWomen : point.inflationMen,
        }))} gender={gender} metric="purchasingPower" label={`Reallønnsvekst basert på median månedslønn for ${occupationLabel} · ${genderLabel.toLowerCase()}`} />
      </div>
    </div>
  </div>;
}

const explanations: Record<LaborMetric, string> = {
  workers: "Antall personer i yrkesgruppen. Én person kan ha flere arbeidsforhold; grafen viser personer, ikke antall jobber.",
  age: "Gjennomsnittsalder blant arbeidstakerne i yrkesgruppen, målt i år. Endringer kan skyldes at sammensetningen av arbeidstakerne endrer seg.",
  hours: "Gjennomsnittlig avtalt ukentlig arbeidstid i arbeidsforholdene. Tallene viser avtalt arbeidstid, ikke faktisk arbeidet tid.",
};

export function LaborMarketExplorer({ data, occupationLabel }: { data: LaborMarketData; occupationLabel: string }) {
  const id = useId();
  const [metric, setMetric] = useState<LaborMetric>("workers");
  const [gender, setGender] = useState<GenderKey>("all");
  const [period, setPeriod] = useState<Period>("20");
  const points = data[metric];
  const visible = inPeriod(points, period);
  const latest = points.at(-1);
  const value = latest?.[gender];
  const label = metricOptions.find((option) => option.value === metric)!.label;
  const genderLabel = genderOptions.find((option) => option.value === gender)!.label;
  const unit = metric === "workers" ? "personer" : metric === "age" ? "år" : "timer/uke";

  function navigateTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "Home" ? 0 : event.key === "End" ? metricOptions.length - 1
      : event.key === "ArrowRight" ? (index + 1) % metricOptions.length
        : event.key === "ArrowLeft" ? (index + metricOptions.length - 1) % metricOptions.length : null;
    if (next === null) return;
    event.preventDefault();
    setMetric(metricOptions[next].value);
    document.getElementById(`${id}-${metricOptions[next].value}`)?.focus();
  }

  return <div className={styles.explorer}>
    <div className={styles.tabs} role="tablist" aria-label="Mål for arbeidsmarkedet">
      {metricOptions.map((option, index) => <button key={option.value} type="button" role="tab" id={`${id}-${option.value}`} aria-controls={`${id}-panel`} aria-selected={metric === option.value} tabIndex={metric === option.value ? 0 : -1}
        onClick={() => setMetric(option.value)} onKeyDown={(event) => navigateTab(event, index)}>{option.label}</button>)}
    </div>
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${metric}`} className={styles.layout}>
      <div className={styles.insight}>
        <div className={styles.laborHeader} aria-live="polite" aria-atomic="true">
          <p className={styles.laborNumber}>{value == null ? "Ikke tilgjengelig" : <AnimatedNumber value={value} format={metric === "workers" ? undefined : decimalFormat} suffix={` ${unit}`} className={styles.laborValue} />}</p>
          <p className={styles.valueLabel}>{label} · {genderLabel.toLowerCase()}</p>
          <p className={styles.periodLabel}>{formatStatisticsPeriod(latest?.periodCode) ?? "Ingen tilgjengelig periode"}</p>
        </div>
        <p className={styles.description}>{explanations[metric]}</p>
      </div>
      <div className={styles.plotArea}>
        <div className={styles.controls}>
          <SegmentedControl label="Kjønn i arbeidsmarkedet" value={gender} options={genderOptions} onChange={setGender} variant="gender" />
          <SegmentedControl label="Periode for arbeidsmarkedet" value={period} options={periodOptions} onChange={setPeriod} />
        </div>
        <QuarterlyChart points={visible.map((point) => ({ periodCode: point.periodCode, value: point[gender] }))} gender={gender} metric={metric as QuarterlyMetric} label={`${label} for ${occupationLabel} · ${genderLabel.toLowerCase()}`} />
      </div>
    </div>
  </div>;
}
