"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { convertMonthlySalary, formatSalaryChange } from "@/lib/profession-design";
import type { AnnualGenderSalaryPoint, SalaryChartPoint, SalaryGender, SalaryUnit } from "@/lib/profession-design";
import { SalaryChart } from "./salary-chart";
import { SegmentedControl } from "./segmented-control";
import styles from "./profession-design.module.css";

type ProfessionTestHeroProps = {
  children: ReactNode;
  latest?: SalaryChartPoint;
  historical: boolean;
  heroSalaryPoints: AnnualGenderSalaryPoint[];
  occupationLabel: string;
  yearGrowth: number | null;
};

export function ProfessionTestHero({ children, latest, historical, heroSalaryPoints, occupationLabel, yearGrowth }: ProfessionTestHeroProps) {
  const [unit, setUnit] = useState<SalaryUnit>("month");
  const [period, setPeriod] = useState("10");
  const [gender, setGender] = useState<SalaryGender>("all");
  if (!latest) return <div className={styles.heroGrid}>
    <div className={styles.heroCopy}>
      {children}
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a></p>
    </div>
  </div>;
  const hasHistory = heroSalaryPoints.length > 1;
  const visiblePoints = heroSalaryPoints.filter((point) => point.year >= latest.year - Number(period))
    .map((point) => ({ year: point.year, value: point[gender] }));
  const labels = { year: "Årslønn", month: "Månedslønn", hour: "Timelønn" };
  const genderLabels = { all: "Alle", women: "Kvinner", men: "Menn" };
  const trend = yearGrowth === null ? "" : yearGrowth > 0 ? styles.positive : yearGrowth < 0 ? styles.negative : styles.neutral;

  return <div className={styles.heroGrid} data-single-salary={!hasHistory || undefined}>
    <div className={styles.heroCopy}>
      {children}
      <div className={styles.salaryBlock}>
        <div aria-live="polite" aria-atomic="true">
          <p className={styles.salaryLabel}>{labels[unit]}{historical && ` i ${latest.year}`}</p>
          <p className={styles.primarySalary}><AnimatedNumber value={convertMonthlySalary(latest.value, unit)} suffix=" kr" /></p>
        </div>
        <p className={`${styles.annualChange} ${trend}`}>
          {yearGrowth === null ? "Årsendring er ikke tilgjengelig" : <><span aria-hidden="true">{yearGrowth > 0 ? "↗" : yearGrowth < 0 ? "↘" : "→"}</span> {formatSalaryChange(yearGrowth)} {historical ? `fra ${latest.year - 1} til ${latest.year}` : "siste år"}</>}
        </p>
        <SegmentedControl label="Vis lønn per" value={unit} onChange={setUnit} variant="unit" options={[
          { value: "year", label: "År" }, { value: "month", label: "Måned" }, { value: "hour", label: "Time" },
        ]} />
        <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a></p>
        <p className={styles.unitNote} aria-live="polite">
          {unit === "hour" ? "Anslag: månedslønn × 12 / 1 950 timer (37,5 t/uke)." : unit === "year" ? "Beregnet som månedslønn × 12, ikke målt årsinntekt." : ""}
        </p>
      </div>
    </div>
    {hasHistory && <div className={styles.heroChart}>
      <div className={styles.chartHeading}>
        <h2>Lønnsutvikling</h2>
        <SegmentedControl label="Periode for lønnsutvikling" value={period} onChange={setPeriod} options={[
          { value: "1", label: "1 år" }, { value: "5", label: "5 år" }, { value: "10", label: "10 år" },
        ]} />
      </div>
      <div className={styles.heroChartFilters}>
        <SegmentedControl label="Kjønn for lønnsutvikling" value={gender} onChange={setGender} variant="gender" options={[
          { value: "all", label: "Alle" }, { value: "women", label: "Kvinner" }, { value: "men", label: "Menn" },
        ]} />
        <p className={styles.heroChartSelection}>Viser {labels[unit].toLocaleLowerCase("nb-NO")} · {genderLabels[gender]}</p>
      </div>
      <SalaryChart points={visiblePoints} unit={unit} gender={gender} label={`${labels[unit]} · ${genderLabels[gender]} · ${visiblePoints[0]?.year ?? latest.year}–${latest.year}`} occupationLabel={`${occupationLabel} · ${genderLabels[gender]}`} />
    </div>}
  </div>;
}
