"use client";

import { useState } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import type { SalaryCompositionData } from "@/lib/profession-design-sections";
import { SegmentedControl } from "./segmented-control";
import { AnimatedBarDiagram } from "./animated-bar-diagram";
import { chartGenderStyles } from "./chart-gender-palette";
import shared from "./profession-design.module.css";
import styles from "./sections.module.css";

function salaryOrUnavailable(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value)
    ? <AnimatedNumber value={value} suffix=" kr" /> : "Ikke tilgjengelig";
}

export function SalaryComposition({ data }: { data: SalaryCompositionData }) {
  const [gender, setGender] = useState<"all" | "women" | "men">("all");
  const selected = data.groups.find((group) => group.key === gender);
  const components = [
    { label: "Avtalt lønn", value: selected?.contracted, className: styles.contracted },
    { label: "Uregelmessige tillegg", value: selected?.irregular, className: styles.irregular },
    { label: "Bonus", value: selected?.bonus, className: styles.bonus },
  ];
  const canShowBar = selected && typeof selected.total === "number" && selected.total >= 0
    && components.every(({ value }) => typeof value === "number" && Number.isFinite(value) && value >= 0);

  return <section className={`${styles.section} ${styles.mint}`} aria-labelledby="salary-composition-heading" style={chartGenderStyles[gender]} data-chart-gender={gender}>
    <div className={shared.container}>
      <div className={styles.heading}>
        <div>
          <h2 id="salary-composition-heading" tabIndex={-1} className={shared.sectionTitle}>Hva består lønnen av?</h2>
          <p className={shared.sectionIntro}>Avtalt lønn, uregelmessige tillegg og bonus utgjør samlet månedslønn. Vi viser gjennomsnitt, fordi medianene for de enkelte lønnsdelene ikke kan summeres.</p>
        </div>
        <SegmentedControl label="Kjønn i lønnssammensetningen" value={gender} onChange={setGender} variant="gender"
          options={data.groups.map((group) => ({ value: group.key, label: group.label }))} />
      </div>
      <AnimatedBarDiagram className={styles.compositionBody} dataKey={gender} name="salary-composition" aria-live="polite" aria-atomic="true">
        <div className={styles.totalSalary}>
          <p>Gjennomsnittlig samlet månedslønn · {selected?.label ?? "Alle"}</p>
          <strong>{salaryOrUnavailable(selected?.total)}</strong>
        </div>
        {canShowBar ? <div className={styles.compositionBar} aria-hidden="true" data-bar-reveal="0">
          {components.map((component) => <span key={component.label} className={component.className}
            data-bar-width={component.label}
            style={{ width: `${selected.total! > 0 ? (component.value as number) / selected.total! * 100 : 0}%` }} />)}
        </div> : <p className={styles.empty}>En fullstendig lønnsfordeling er ikke tilgjengelig.</p>}
        <dl className={styles.components}>
          {components.map((component) => <div key={component.label}>
            <dt><span className={`${styles.swatch} ${component.className}`} aria-hidden="true" />{component.label}</dt>
            <dd>{salaryOrUnavailable(component.value)}</dd>
          </div>)}
        </dl>
        <div className={styles.overtime}>
          <div><h3>Overtidsbetaling</h3><p>Gjennomsnitt per måned. Kommer i tillegg til månedslønnen over.</p></div>
          <strong>{salaryOrUnavailable(selected?.overtime)}</strong>
        </div>
      </AnimatedBarDiagram>
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a></p>
    </div>
  </section>;
}
