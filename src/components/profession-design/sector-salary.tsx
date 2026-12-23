import { formatSalary } from "@/lib/profession-design";
import { buildSectorSalaryIntro, type SectorSalaryData } from "@/lib/profession-design-sector-salary";
import { AnimatedBarDiagram } from "./animated-bar-diagram";
import shared from "./profession-design.module.css";
import styles from "./sector-salary.module.css";

export function SectorSalary({ data, occupationLabel }: { data: SectorSalaryData; occupationLabel: string }) {
  if (data.sectors.length < 2) return null;
  const maximum = Math.max(...data.sectors.map((sector) => sector.median));

  return <section className={styles.section} aria-labelledby="sector-salary-heading" data-sector-salary-section>
    <div className={shared.container}>
      <h2 id="sector-salary-heading" tabIndex={-1} className={shared.sectionTitle}>Lønn etter sektor</h2>
      <p className={shared.sectionIntro}>{buildSectorSalaryIntro(data, occupationLabel)}</p>
      <p className={styles.period}>Median månedslønn · {data.year}</p>
      <AnimatedBarDiagram className={styles.diagram} name="sector-salary">
        <ul className={styles.rows} aria-label={`Median månedslønn etter sektor i ${data.year}`}>
          {data.sectors.map((sector, index) => <li key={sector.key} data-sector-salary-row={sector.key} data-sector-salary-median={sector.median}>
            <div className={styles.rowHeading}>
              <h3>{sector.label}</h3>
              <strong>{formatSalary(sector.median)}</strong>
            </div>
            <div className={styles.track} aria-hidden="true">
              <span data-bar-reveal={index} style={{ width: `${maximum > 0 ? sector.median / maximum * 100 : 0}%` }} />
            </div>
          </li>)}
        </ul>
      </AnimatedBarDiagram>
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a></p>
    </div>
  </section>;
}
