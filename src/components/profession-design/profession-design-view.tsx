import { Fragment } from "react";
import Link from "next/link";
import { SectionsWithAds } from "./profession-ads";
import { ProfessionTestHero } from "@/components/profession-design/profession-test-hero";
import { ProfessionAwards } from "@/components/profession-design/profession-awards";
import { SalaryDistribution } from "@/components/profession-design/salary-distribution";
import { MinimumWageSection } from "@/components/profession-design/minimum-wage-section";
import { SalaryChart } from "@/components/profession-design/salary-chart";
import { SalaryComposition } from "@/components/profession-design/salary-composition";
import { SectorSalary } from "@/components/profession-design/sector-salary";
import { GenderComparison } from "@/components/profession-design/gender-comparison";
import { PurchasingPowerSection, LaborMarketSection } from "@/components/profession-design/quarterly-sections";
import { RelatedOccupations } from "@/components/profession-design/related-occupations";
import { ProfessionFaq } from "@/components/profession-design/profession-faq";
import { ProfessionSectionNav } from "@/components/profession-design/profession-section-nav";
import { RelatedContent } from "@/components/profession-design/related-content";
import styles from "@/components/profession-design/profession-design.module.css";
import type { getProfessionDesignData } from "@/lib/profession-design-data";
import type { getProfessionDesignContent } from "@/lib/profession-design-content";
import type { QuarterlyDesignPoint } from "@/lib/profession-design-sections";
import { convertMonthlySalary, formatSalary, formatSalaryChange, formatSalaryDecimal, formatSalaryNumber, formatStatisticsPeriod } from "@/lib/profession-design";

type ProfessionData = NonNullable<Awaited<ReturnType<typeof getProfessionDesignData>>>;

type ProfessionDesignViewProps = {
  data: ProfessionData;
  relatedContent: Awaited<ReturnType<typeof getProfessionDesignContent>>;
  analytics?: { occupationCode: string; occupationLabel: string; occupationSlug: string };
};

export function ProfessionDesignView({ data, relatedContent, analytics }: ProfessionDesignViewProps) {
  const { occupationLabel, points, genderComparison, salaryComposition, purchasingPower, laborMarket } = data;
  const hasComposition = salaryComposition.groups.some((group) =>
    [group.total, group.contracted, group.irregular, group.bonus, group.overtime].some((value) => value !== null));
  const hasGenderHistory = genderComparison.history.filter((point) => point.difference !== null).length >= 2;
  const hasPower = purchasingPower.points.slice(-40).some(hasQuarterlyValue)
    || purchasingPower.summaries.some((row) => [row.value, row.women, row.men].some((value) => value !== null));
  const hasLabor = Object.values(laborMarket).some((series) => series.slice(-40).some(hasQuarterlyValue));

  // Samme utvalg styrer meny, innhold og annonseplasseringer.
  const sections = [
    { href: "#pilot-salary-heading", label: "Lønn", content: <SalaryOverview data={data} /> },
    { href: "#salary-distribution-heading", label: "Lønnsfordeling", content: data.groups.length > 0 &&
      <SalaryDistribution groups={data.groups} year={data.distributionYear} occupationLabel={occupationLabel} /> },
    { href: "#minimum-wage-heading", label: "Minstelønn", content: data.minimumWage &&
      <MinimumWageSection data={data.minimumWage} occupationLabel={occupationLabel} /> },
    { href: "#salary-growth-heading", label: "Lønnsutvikling", content: points.length > 1 && <SalaryGrowth data={data} /> },
    { href: "#salary-composition-heading", label: "Lønnsdeler", content: hasComposition &&
      <SalaryComposition data={salaryComposition} /> },
    { href: "#sector-salary-heading", label: "Lønn etter sektor", content: data.sectorSalary &&
      <SectorSalary data={data.sectorSalary} occupationLabel={occupationLabel} /> },
    { href: "#gender-comparison-heading", label: "Kjønnsforskjell", content:
      (genderComparison.difference !== null || hasGenderHistory) &&
      <GenderComparison data={genderComparison} showHistory={hasGenderHistory} occupationLabel={occupationLabel} /> },
    { href: "#purchasing-power-heading", label: "Kjøpekraft", content: hasPower &&
      <PurchasingPowerSection data={purchasingPower} occupationLabel={occupationLabel} /> },
    { href: "#labor-market-heading", label: "Arbeidsmarked", content: hasLabor &&
      <LaborMarketSection data={laborMarket} occupationLabel={occupationLabel} /> },
    { href: "#related-occupations-heading", label: "Relaterte yrker", content: data.relatedOccupations.length > 0 &&
      <RelatedOccupations occupations={data.relatedOccupations} occupationLabel={occupationLabel} points={points} /> },
    { href: "#profession-faq-heading", label: "Spørsmål og svar", content:
      <ProfessionFaq items={data.faq} occupationLabel={occupationLabel} /> },
    { href: "#related-content-heading", label: "Artikler og nyheter", content:
      (relatedContent.articles.length > 0 || relatedContent.news.length > 0) &&
      <RelatedContent content={relatedContent} occupationLabel={occupationLabel} /> },
  ].filter(({ content }) => content);

  return <div className={styles.page} data-profession-design>
    <ProfessionSectionNav items={sections.map(({ href, label }) => ({ href, label }))} analytics={analytics} />
    <SectionsWithAds>
      {sections.map(({ href, content }) => <Fragment key={href}>{content}</Fragment>)}
    </SectionsWithAds>
  </div>;
}

function hasQuarterlyValue(point: QuarterlyDesignPoint) {
  return point.all !== null || point.women !== null || point.men !== null;
}

function growthClass(value: number | null) {
  return value === null || value === 0 ? styles.neutral : value > 0 ? styles.positive : styles.negative;
}

function SalaryOverview({ data }: { data: ProfessionData }) {
  const { latest, yearGrowth, fiveYearGrowth, occupationLabel } = data;
  const sentenceLabel = occupationLabel.toLocaleLowerCase("nb-NO");
  // Behold normal størrelse så lenge det lengste ordet får plass i tittelkolonnen.
  const longestWord = Math.max(1, ...sentenceLabel.split(/[\s/–-]+/).map((word) => word.length));
  const occupationDescription = data.occupationDescription
    ? `${occupationLabel} ${data.occupationDescription.charAt(0).toLocaleLowerCase("nb-NO")}${data.occupationDescription.slice(1)}` : null;
  const introduction = !latest
    ? `SSB har ikke publisert median månedslønn for ${sentenceLabel} i den årlige lønnsstatistikken.`
    : data.historical
      ? `Siste publiserte medianlønn for ${sentenceLabel} var ${formatSalaryNumber(latest.value)} kroner i måneden i ${latest.year}.`
      : `Medianlønnen for ${sentenceLabel} i Norge er ${formatSalaryNumber(latest.value)} kroner i måneden.`;

  return <>
    <section className={styles.heroSection} aria-labelledby="pilot-salary-heading">
      <div className={styles.container}>
        <nav className={styles.breadcrumbs} aria-label="Brødsmulesti">
          <ol><li><Link href="/">Hjem</Link></li><li><Link href="/yrker">Yrker</Link></li><li aria-current="page">{occupationLabel}</li></ol>
        </nav>
        <ProfessionTestHero latest={latest} historical={data.historical} heroSalaryPoints={data.heroSalaryPoints} occupationLabel={occupationLabel} yearGrowth={yearGrowth}>
          <h1 id="pilot-salary-heading" tabIndex={-1}>
            <span style={{ fontSize: `clamp(1.25rem, ${180 / longestWord}cqi, 1em)` }}>Lønnen til {sentenceLabel}</span>
          </h1>
          <p className={styles.heroIntro}>{introduction} {occupationDescription}</p>
        </ProfessionTestHero>
        <dl className={styles.metrics}>
          {latest && <div className={styles.metric}><dt>Årslønn</dt><dd>{formatSalary(convertMonthlySalary(latest.value, "year"))}</dd><small>Beregnet: månedslønn × 12 · {latest.year}</small></div>}
          {latest && fiveYearGrowth !== null && <div className={styles.metric}><dt>{data.historical ? "Lønnsvekst over 5 år" : "Lønnsvekst siste 5 år"}</dt><dd className={growthClass(fiveYearGrowth)}>{formatSalaryChange(fiveYearGrowth)}</dd><small>{latest.year - 5}–{latest.year} · nominell medianlønn</small></div>}
          {data.workforce?.employees != null && <div className={styles.metric}><dt>Arbeidstakere</dt><dd>{formatSalaryNumber(data.workforce.employees)}</dd><small>{formatStatisticsPeriod(data.workforce.periodCode)} · personer</small></div>}
          {data.age?.averageAll != null && <div className={styles.metric}><dt>Snittalder</dt><dd>{formatSalaryDecimal(data.age.averageAll)} år</dd><small>{formatStatisticsPeriod(data.age.periodCode)}</small></div>}
        </dl>
      </div>
    </section>
    {data.awards.length > 0 && <ProfessionAwards awards={data.awards} occupationLabel={occupationLabel} />}
  </>;
}

function SalaryGrowth({ data }: { data: ProfessionData }) {
  const { latest, points, fiveYearGrowth, occupationLabel } = data;
  if (!latest || points.length < 2) return null;
  const sentenceLabel = occupationLabel.toLocaleLowerCase("nb-NO");
  const baseline = points.find((point) => point.year === latest.year - 5);
  const hasComparison = data.comparisonPoints.some((point) => point.comparison !== undefined);
  const growthTone = growthClass(fiveYearGrowth);
  const growthDifference = fiveYearGrowth !== null && data.nationalFiveYearGrowth !== null
    ? fiveYearGrowth - data.nationalFiveYearGrowth : null;
  return (
    <section className={`${styles.container} ${styles.growthSection}`} aria-labelledby="salary-growth-heading">
      <h2 id="salary-growth-heading" tabIndex={-1} className={styles.sectionTitle}>Hvordan har lønnen utviklet seg?</h2>
      <div className={styles.growthGrid}>
        <div className={styles.growthInsight}>
          <p className={`${styles.growthValue} ${growthTone}`}>{fiveYearGrowth === null ? "—" : formatSalaryChange(fiveYearGrowth)}</p>
          <p className={styles.growthLabel}>{data.historical ? `Lønnsvekst fra ${latest.year - 5} til ${latest.year}` : "Lønnsvekst de siste fem årene"}</p>
          <p className={styles.growthExplanation}>
            {baseline ? <>Median månedslønn for {sentenceLabel} {latest.value > baseline.value ? "økte" : latest.value < baseline.value ? "falt" : "var uendret"} fra {formatSalary(baseline.value)} i {baseline.year} til {formatSalary(latest.value)} i {latest.year}. </> : "Fem års sammenlignbare data er ikke tilgjengelige. "}
            {data.nationalFiveYearGrowth === null ? "Sammenlignbar lønnsvekst for alle yrker er ikke tilgjengelig." : <>For alle yrker var lønnsveksten {formatSalaryDecimal(data.nationalFiveYearGrowth)} prosent i samme periode. {growthDifference !== null && (Math.abs(growthDifference) < 0.05 ? "Yrkesgruppens lønnsvekst var dermed omtrent lik veksten for alle yrker." : <>Yrkesgruppens lønnsvekst var dermed {formatSalaryDecimal(Math.abs(growthDifference))} prosentpoeng {growthDifference > 0 ? "høyere" : "lavere"}.</>)}</>}
          </p>
        </div>
        <div className={styles.growthChart}>
          <SalaryChart points={data.comparisonPoints} occupationLabel={occupationLabel} comparison={hasComparison} label={`Median månedslønn ${data.comparisonPoints[0].year}–${latest.year}, ${sentenceLabel}${hasComparison ? " og alle yrker" : ""}`} />
          <p className={styles.growthSource}><a href="https://www.ssb.no/statbank/table/11418/">SSB · tabell 11418</a> · <a href="https://www.ssb.no/statbank/table/11658/">tabell 11658</a></p>
        </div>
      </div>
    </section>
  );
}
