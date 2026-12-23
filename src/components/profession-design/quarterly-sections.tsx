import type { LaborMarketData, PurchasingPowerData } from "@/lib/profession-design-sections";
import { buildLaborMarketYearIntro } from "@/lib/profession-design-labor-intro";
import { LaborMarketExplorer, PurchasingPowerExplorer } from "./quarterly-explorer";
import base from "./profession-design.module.css";
import styles from "./quarterly.module.css";

export function PurchasingPowerSection({ data, occupationLabel }: { data: PurchasingPowerData; occupationLabel: string }) {
  return <section className={`${styles.section} ${styles.mint}`} aria-labelledby="purchasing-power-heading">
    <div className={base.container}>
      <h2 id="purchasing-power-heading" tabIndex={-1} className={base.sectionTitle}>Hvordan har kjøpekraften utviklet seg for {occupationLabel.toLocaleLowerCase("nb-NO")}?</h2>
      <PurchasingPowerExplorer data={data} occupationLabel={occupationLabel} />
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11658/">SSB · tabell 11658</a> · <a href="https://www.ssb.no/statbank/table/14700/">tabell 14700</a></p>
    </div>
  </section>;
}

export function LaborMarketSection({ data, occupationLabel }: { data: LaborMarketData; occupationLabel: string }) {
  return <section className={styles.section} aria-labelledby="labor-market-heading">
    <div className={base.container}>
      <h2 id="labor-market-heading" tabIndex={-1} className={base.sectionTitle}>Hvordan utvikler arbeidsmarkedet seg?</h2>
      <p className={base.sectionIntro}>{buildLaborMarketYearIntro(data.workers, occupationLabel)}</p>
      <LaborMarketExplorer data={data} occupationLabel={occupationLabel} />
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11658/">SSB · tabell 11658</a></p>
    </div>
  </section>;
}
