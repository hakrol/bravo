import { formatSalary, formatSalaryDecimal } from "@/lib/profession-design";
import type { GenderComparisonData } from "@/lib/profession-design-sections";
import { AnimatedBarDiagram } from "./animated-bar-diagram";
import { GenderGapHistory } from "./gender-gap-history";
import shared from "./profession-design.module.css";
import styles from "./sections.module.css";

export function GenderComparison({ data, occupationLabel, showHistory }: {
  data: GenderComparisonData;
  occupationLabel: string;
  showHistory: boolean;
}) {
  const rows = [{ label: "Kvinner", value: data.women }, { label: "Menn", value: data.men }];
  const maximum = Math.max(...rows.map(({ value }) => value ?? 0));
  const hasComparison = data.women !== null && data.men !== null && data.difference !== null && data.percent !== null;
  const direction = hasComparison && data.women! < data.men! ? "lavere" : "høyere";

  return <section className={styles.section} aria-labelledby="gender-comparison-heading">
    <div className={shared.container}>
      <h2 id="gender-comparison-heading" tabIndex={-1} className={shared.sectionTitle}>Hva skiller lønnen til kvinner og menn?</h2>
      <p className={shared.sectionIntro}>{!hasComparison ? `For ${occupationLabel.toLocaleLowerCase("nb-NO")} finnes det sammenlignbare lønnstall for kvinner og menn bare for tidligere år.`
        : data.difference === 0 ? `Kvinner og menn blant ${occupationLabel} har samme median månedslønn${data.year ? ` i ${data.year}` : ""}.`
          : `Blant ${occupationLabel} tjener ${data.difference! > 0 ? "menn" : "kvinner"} mest: Median månedslønn er ${formatSalary(Math.abs(data.difference!))} høyere enn for ${data.difference! > 0 ? "kvinner" : "menn"}${data.year ? ` i ${data.year}` : ""}.`}</p>
      {hasComparison && <div className={styles.genderGrid}>
        <AnimatedBarDiagram className={styles.genderRows} name="gender-comparison">
          {rows.map((row, index) => <div className={styles.genderRow} key={row.label}>
            <div className={styles.genderRowHeading}><h3>{row.label}</h3><strong>{row.value === null ? "Ikke tilgjengelig" : formatSalary(row.value)}</strong></div>
            <div className={styles.genderTrack} aria-hidden="true"><span data-bar-reveal={index} style={{ width: `${row.value !== null && maximum > 0 ? row.value / maximum * 100 : 0}%` }} /></div>
          </div>)}
        </AnimatedBarDiagram>
        <div className={styles.genderInsight}>
          <p className={styles.genderDifference}>{formatSalary(Math.abs(data.difference!))}</p>
          <p>{data.difference === 0
            ? "Kvinner og menn har samme median månedslønn. Forskjellen er 0,0 %."
            : <>Kvinners medianlønn er {formatSalaryDecimal(Math.abs(data.percent!))} % {direction} enn menns.</>}</p>
        </div>
      </div>}
      {showHistory && <GenderGapHistory points={data.history} />}
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a></p>
    </div>
  </section>;
}
