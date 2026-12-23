import Link from "next/link";
import { formatSalary, type SalaryChartPoint } from "@/lib/profession-design";
import type { RelatedOccupation } from "@/lib/profession-design-sections";
import shared from "./profession-design.module.css";
import styles from "./sections.module.css";

function differenceLabel(median: number | null, reference: number | undefined) {
  if (median === null || reference === undefined) return "Ingen sammenligning";
  const difference = median - reference;
  if (difference === 0) return "Samme medianlønn";
  return <span className={difference > 0 ? styles.more : shared.negative}>
    {formatSalary(Math.abs(difference))} {difference > 0 ? "mer" : "mindre"}
  </span>;
}

export function RelatedOccupations({ occupations, occupationLabel, points }: {
  occupations: RelatedOccupation[];
  occupationLabel: string;
  points: SalaryChartPoint[];
}) {
  const year = occupations[0]?.year;
  const reference = points.find((point) => String(point.year) === year)?.value;
  const label = occupationLabel.toLocaleLowerCase("nb-NO");
  return <section className={`${styles.section} ${styles.mint}`} aria-labelledby="related-occupations-heading">
    <div className={shared.container}>
      <h2 id="related-occupations-heading" tabIndex={-1} className={shared.sectionTitle}>Sammenlign med relaterte yrker</h2>
      <p className={shared.sectionIntro}>{reference === undefined
        ? `Median månedslønn i yrker som er relatert til ${label}.`
        : `Medianlønnen for ${label} var ${formatSalary(reference)} i måneden i ${year}. Se hvor mye mer eller mindre andre yrkesgrupper tjente.`}</p>
      <ul className={styles.relatedList}>
        {occupations.map((occupation) => <li key={occupation.href}>
          <Link href={occupation.href} className={styles.relatedLink}>
            <span className={styles.relatedName}>{occupation.label}</span>
            <span className={styles.relatedSalary}>
              <strong>{occupation.median === null ? "Ikke tilgjengelig" : formatSalary(occupation.median)}</strong>
              <small>{differenceLabel(occupation.median, occupation.year === year ? reference : undefined)}</small>
            </span>
            <span className={styles.relatedArrow} aria-hidden="true">→</span>
          </Link>
        </li>)}
      </ul>
      {occupations.length === 0 ? <p className={styles.empty}>Sammenlignbare yrker er ikke tilgjengelige.</p> : null}
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a></p>
    </div>
  </section>;
}
