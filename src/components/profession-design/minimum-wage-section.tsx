import type { MinimumWageSectionData } from "@/lib/profession-design-minimum-wage";
import { MinimumWageExplorer } from "./minimum-wage-explorer";
import base from "./profession-design.module.css";
import styles from "./minimum-wage.module.css";

export function MinimumWageSection({ data, occupationLabel }: { data: MinimumWageSectionData; occupationLabel: string }) {
  const tariffOnly = data.industries.every((industry) => industry.kind === "tariff");
  return <section className={styles.section} aria-labelledby="minimum-wage-heading" data-minimum-wage-section>
    <div className={base.container}>
      <h2 id="minimum-wage-heading" tabIndex={-1} className={base.sectionTitle}>{tariffOnly ? "Tariffestet minstelønn" : "Minstelønn"} for {occupationLabel.toLocaleLowerCase("nb-NO")}</h2>
      <MinimumWageExplorer data={data} />
    </div>
  </section>;
}
