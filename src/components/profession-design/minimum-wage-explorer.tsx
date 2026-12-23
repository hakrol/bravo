"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { AnimatedNumber } from "@/components/animated-number";
import type { MinimumWageSectionData } from "@/lib/profession-design-minimum-wage";
import { formatMinimumWageDate } from "@/lib/profession-design-minimum-wage-chart";
import { MinimumWageChart } from "./minimum-wage-chart";
import styles from "./minimum-wage.module.css";

const rateFormat = { minimumFractionDigits: 2, maximumFractionDigits: 2 } satisfies Intl.NumberFormatOptions;

export function MinimumWageExplorer({ data }: { data: MinimumWageSectionData }) {
  const id = useId();
  const [industryId, setIndustryId] = useState(data.defaultIndustryId);
  const industry = data.industries.find((item) => item.id === industryId) ?? data.industries[0];
  const [categoryId, setCategoryId] = useState(industry.defaultCategoryId);
  const category = industry.categories.find((item) => item.id === categoryId)
    ?? industry.categories.find((item) => item.id === industry.defaultCategoryId) ?? industry.categories[0];
  const current = category.current;
  const available = current?.hourlyRate !== null && current?.hourlyRate !== undefined && Number.isFinite(current.hourlyRate);
  const sourceHost = new URL(industry.sourceUrl).hostname.replace(/^www\./, "");
  const sourceLabel = industry.kind === "tariff" ? "Virke–HK"
    : sourceHost === "arbeidstilsynet.no" ? "Arbeidstilsynet"
    : sourceHost === "lovdata.no" ? "Lovdata" : sourceHost;

  function changeIndustry(value: string) {
    const next = data.industries.find((item) => item.id === value);
    if (!next) return;
    setIndustryId(next.id);
    setCategoryId(next.defaultCategoryId);
  }

  return <div data-minimum-wage-industry={industry.id} data-minimum-wage-category={category.id}>
    <div className={styles.controls}>
      {data.industries.length > 1 ? <div className={styles.field}>
        <label htmlFor={`${id}-industry`}>Bransje</label>
        <select id={`${id}-industry`} value={industry.id} onChange={(event) => changeIndustry(event.target.value)} data-minimum-wage-industry-select>
          {data.industries.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </div> : null}
      {industry.categories.length > 1 ? <div className={styles.field}>
        <label htmlFor={`${id}-category`}>Satsgruppe</label>
        <select id={`${id}-category`} value={category.id} onChange={(event) => setCategoryId(event.target.value)} data-minimum-wage-category-select>
          {industry.categories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </div> : null}
    </div>
    <div className={styles.layout}>
      <div className={styles.insight}>
        <p className={styles.kind}>{industry.kind === "tariff" ? "Tariffsats" : "Lovpålagt minstelønn"}</p>
        <div aria-live="polite" aria-atomic="true">
          <p className={styles.value} data-minimum-wage-current>{available ? <AnimatedNumber value={current!.hourlyRate!} format={rateFormat} suffix=" kr/time" className={styles.rate} /> : <span className={styles.unavailable}>Ikke tilgjengelig</span>}</p>
          <p className={styles.category}>{category.label}</p>
          <p className={styles.date}>{current && available ? `Gjeldende fra ${formatMinimumWageDate(current.effectiveFrom)}` : "Gjeldende sats er ikke tilgjengelig."}</p>
        </div>
        <p className={styles.scope}>{industry.scopeNote}</p>
        <Link className={styles.detailLink} href={industry.detailHref}>{industry.kind === "tariff" ? "Se tariffsatser og vilkår" : "Se alle minstelønnssatser og regler"}<span aria-hidden="true"> →</span></Link>
      </div>
      <div className={styles.plot}>
        <p className={styles.chartLabel}>Historisk utvikling · kr/time</p>
        <MinimumWageChart category={category} asOf={data.asOf} industryLabel={industry.label} identity={`${industry.id}:${category.id}`} />
      </div>
    </div>
    <p className={styles.source}><a href={industry.sourceUrl}>{sourceLabel}</a></p>
  </div>;
}
