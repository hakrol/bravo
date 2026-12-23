import type { ProfessionFaqItem } from "@/lib/profession-design-sections";
import shared from "./profession-design.module.css";
import styles from "./sections.module.css";

export function ProfessionFaq({ items, occupationLabel }: { items: ProfessionFaqItem[]; occupationLabel: string }) {
  return <section className={styles.section} aria-labelledby="profession-faq-heading">
    <div className={shared.container}>
      <h2 id="profession-faq-heading" tabIndex={-1} className={shared.sectionTitle}>Vanlige spørsmål om lønn for {occupationLabel}</h2>
      <div className={styles.faqList}>
        {items.map((item) => <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>)}
      </div>
      <p className={styles.source}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a> · <a href="https://www.ssb.no/statbank/table/11658/">tabell 11658</a></p>
    </div>
  </section>;
}
