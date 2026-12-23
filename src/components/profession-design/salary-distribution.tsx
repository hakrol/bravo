"use client";

import { useState } from "react";
import { AnimatedNumber } from "@/components/animated-number";
import { formatSalaryNumber } from "@/lib/profession-design";
import type { DistributionGroup } from "@/lib/profession-design";
import { SegmentedControl } from "./segmented-control";
import { chartGenderStyles } from "./chart-gender-palette";
import { useSalaryDistributionMotion } from "./use-salary-distribution-motion";
import styles from "./profession-design.module.css";

export function SalaryDistribution({ groups, year, occupationLabel }: { groups: DistributionGroup[]; year?: string; occupationLabel: string }) {
  const [gender, setGender] = useState(groups[0]?.key);
  const selected = groups.find((group) => group.key === gender);
  const { bodyRef, introRef, onFilterChange } = useSalaryDistributionMotion(Boolean(selected));

  function changeGender(value: DistributionGroup["key"]) {
    onFilterChange(value !== gender);
    if (value === gender) return;
    setGender(value);
  }
  return <section className={styles.distributionSection} aria-labelledby="salary-distribution-heading" style={chartGenderStyles[gender ?? "all"]} data-chart-gender={gender ?? "all"}>
    <div className={styles.container}>
      <div className={styles.distributionHeading}>
        <div>
          <h2 id="salary-distribution-heading" tabIndex={-1} className={styles.sectionTitle}>Hvor mye kan {occupationLabel} tjene?</h2>
          <p ref={introRef} className={styles.sectionIntro} aria-live="polite" aria-atomic="true">
            {selected ? <>Halvparten av {selected.subject} tjener mellom <span className={styles.nowrap}>{formatSalaryNumber(selected.p25)}</span> og <span className={styles.nowrap}>{formatSalaryNumber(selected.p75)}</span> kroner i måneden.</> : "Kvartilverdier er ikke tilgjengelige i datagrunnlaget."}
          </p>
        </div>
        {selected ? <SegmentedControl label="Kjønn i lønnsfordelingen" value={selected.key} onChange={changeGender} variant="gender" options={groups.map((group) => ({ value: group.key, label: group.label }))} /> : null}
      </div>
      {selected ? <div ref={bodyRef} className={styles.distributionBody} aria-live="polite" aria-atomic="true" data-distribution-body>
        <div className={styles.quartiles}>
          <div data-distribution-part="lower-value" data-distribution-reveal><p>Nedre kvartil</p><strong><AnimatedNumber value={selected.p25} suffix=" kr" /></strong></div>
          <div data-distribution-part="median-value" data-distribution-reveal><p>Median</p><strong className={styles.medianValue}><AnimatedNumber value={selected.median} suffix=" kr" /></strong></div>
          <div data-distribution-part="upper-value" data-distribution-reveal><p>Øvre kvartil</p><strong><AnimatedNumber value={selected.p75} suffix=" kr" /></strong></div>
        </div>
        <div className={styles.distributionTrack} aria-hidden="true" data-distribution-part="track" data-distribution-reveal>
          <div className={styles.distributionMiddle} data-distribution-part="range" />
          <span className={styles.lowerMarker} data-distribution-part="lower" /><span className={styles.medianMarker} data-distribution-part="median" /><span className={styles.upperMarker} data-distribution-part="upper" />
        </div>
        <div className={styles.percentileLabels} data-distribution-part="labels" data-distribution-reveal><p>25 % tjener mindre</p><p>50 % tjener mindre</p><p>25 % tjener mer</p></div>
      </div> : null}
      <p className={styles.distributionNote}>Skjematisk fordeling etter persentil, ikke en proporsjonal lønnsskala. <a href="https://www.ssb.no/statbank/table/11418/">SSB · {year ?? "siste tilgjengelige år"}</a>.</p>
    </div>
  </section>;
}
