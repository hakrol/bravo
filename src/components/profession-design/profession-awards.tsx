import Link from "next/link";
import type { ProfessionAward } from "@/lib/profession-design-awards";
import { ProfessionAwardsMotion } from "./profession-awards-motion";
import styles from "./profession-awards.module.css";

export function ProfessionAwards({ awards, occupationLabel }: {
  awards: ProfessionAward[];
  occupationLabel: string;
}) {
  if (awards.length === 0) return null;

  return (
    <section className={styles.awards} aria-label={`Utmerkelser for ${occupationLabel.toLocaleLowerCase("nb-NO")}`}>
      <ProfessionAwardsMotion className={styles.list}>
        {awards.map((award) => (
          <li key={award.href}>
            <Link className={styles.award} href={award.href}
              aria-label={`${occupationLabel}: Topp ${award.top} i ${award.label.toLocaleLowerCase("nb-NO")}, plass ${award.rank}. Se topp 50-listen.`}>
              <span className={styles.medal} data-top={award.top}>
                <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
                  <circle cx="50" cy="48" r="32" />
                  <path d="M32 88C10 78 3 54 14 32M68 88c22-10 29-34 18-56" />
                  <path d="M24 83c-9 0-14-5-15-12 8 0 13 4 15 12Zm-9-15C7 65 4 59 5 52c8 3 11 8 10 16Zm-3-18C6 45 6 38 9 32c6 5 7 11 3 18Zm3-17c-3-7-1-13 4-18 4 7 3 13-4 18Zm61 50c9 0 14-5 15-12-8 0-13 4-15 12Zm9-15c8-3 11-9 10-16-8 3-11 8-10 16Zm3-18c6-5 6-12 3-18-6 5-7 11-3 18Zm-3-17c3-7 1-13-4-18-4 7-3 13 4 18Z" />
                </svg>
                <span className={styles.medalText}><span>Topp</span><strong>{award.top}</strong></span>
              </span>
              <span className={styles.label}>{award.label}</span>
              <span className={styles.rank}>Plass {award.rank}</span>
            </Link>
          </li>
        ))}
      </ProfessionAwardsMotion>
    </section>
  );
}
