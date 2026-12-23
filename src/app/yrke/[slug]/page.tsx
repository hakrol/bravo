import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProfessionDesignView } from "@/components/profession-design/profession-design-view";
import { getAnnualSalaryPoints } from "@/lib/profession-design";
import { getProfessionDesignContent } from "@/lib/profession-design-content";
import { getProfessionDesignData } from "@/lib/profession-design-data";
import { professionMinimumWageIndustries } from "@/lib/profession-design-minimum-wage";
import { buildSectorSalaryData } from "@/lib/profession-design-sector-salary";
import {
  formatOccupationDisplayLabel,
} from "@/lib/occupation-detail-pages";
import { getOccupationHeroImages } from "@/lib/occupation-hero-images";
import {
  getOccupationDetailViewModelBySlug,
  getOccupationDetailViewModelStaticParams,
  type OccupationDetailViewModel,
} from "@/lib/occupation-detail-view-models";
import { getAbsoluteUrl, siteConfig } from "@/lib/site-config";

export const revalidate = 2592000;

type OccupationDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const generateStaticParams = getOccupationDetailViewModelStaticParams;

export async function generateMetadata({
  params,
}: OccupationDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getOccupationDetailViewModelBySlug(slug);

  if (!detail) {
    return {};
  }

  const seo = buildOccupationSeo(detail);
  const heroImages = getOccupationHeroImages(detail.detailPage.occupationCode);

  return {
    title: {
      absolute: seo.title,
    },
    description: seo.description,
    alternates: {
      canonical: detail.detailPage.href,
    },
    openGraph: {
      type: "website",
      locale: "nb_NO",
      url: detail.detailPage.href,
      siteName: siteConfig.name,
      title: seo.title,
      description: seo.description,
      images: [
        {
          url: heroImages.desktop,
          alt: `Lønn og lønnsutvikling for ${seo.searchName}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [heroImages.desktop],
    },
  };
}

export default async function OccupationDetailPage({
  params,
}: OccupationDetailPageProps) {
  const { slug } = await params;
  const detail = await getOccupationDetailViewModelBySlug(slug);

  if (!detail) {
    notFound();
  }

  const { occupationCode, label, slug: canonicalSlug } = detail.detailPage;
  // Bare yrker med datostyrte satser må vente på en forespørsel før valg av Oslo-dato.
  if (professionMinimumWageIndustries[occupationCode]) await connection();
  const [data, relatedContent] = await Promise.all([
    getProfessionDesignData(slug),
    getProfessionDesignContent(canonicalSlug),
  ]);
  if (!data) notFound();
  const structuredData = buildOccupationStructuredData(detail);

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
        type="application/ld+json"
      />
      <ProfessionDesignView data={data} relatedContent={relatedContent}
        analytics={{ occupationCode, occupationLabel: label, occupationSlug: canonicalSlug }} />
    </>
  );
}

function buildOccupationSeo(detail: OccupationDetailViewModel) {
  const searchName = formatOccupationDisplayLabel(detail.detailPage.label);
  const distribution = detail.data.distribution;
  const points = getAnnualSalaryPoints(detail.data.medianBasicSalarySeries);
  const latest = points.at(-1);
  const dataYear = latest?.year.toString();
  const medianMonthlySalary = latest?.value;
  const formattedSalary = isFiniteNumber(medianMonthlySalary)
    ? medianMonthlySalary.toLocaleString("nb-NO", { maximumFractionDigits: 0 })
    : null;
  const titleCore = [
    `${searchName} lønn`,
    dataYear,
  ].filter(Boolean).join(" ");
  const titleWithSalary = formattedSalary
    ? `${titleCore}: ${formattedSalary} kr/mnd`
    : titleCore;
  const brandedTitle = `${titleWithSalary} | ${siteConfig.name}`;
  const title = brandedTitle.length <= 65 ? brandedTitle : titleWithSalary;
  const description = buildSeoDescription({
    dataYear,
    formattedSalary,
    searchName,
    hasGenderGap: isFiniteNumber(distribution?.women?.median) && isFiniteNumber(distribution?.men?.median),
    hasSectors: !!buildSectorSalaryData(detail.data.sectorSalarySeries),
    hasHistory: points.length > 1,
  });

  return {
    dataYear,
    description,
    formattedSalary,
    medianMonthlySalary,
    searchName,
    title,
  };
}

function buildSeoDescription({
  dataYear,
  formattedSalary,
  searchName,
  hasGenderGap,
  hasSectors,
  hasHistory,
}: {
  dataYear?: string;
  formattedSalary: string | null;
  searchName: string;
  hasGenderGap: boolean;
  hasSectors: boolean;
  hasHistory: boolean;
}) {
  const normalizedName = searchName.toLowerCase();

  if (formattedSalary && dataYear) {
    const topics = ["årslønn", "timelønn"];
    if (hasGenderGap) topics.push("kjønnsforskjeller");
    if (hasSectors) topics.push("lønn etter sektor");
    if (hasHistory) topics.push("lønnsutvikling");
    const summary = new Intl.ListFormat("nb-NO").format(topics);
    const fullDescription = `Medianlønn for ${normalizedName} i ${dataYear} var ${formattedSalary} kr per måned. Se ${summary} fra SSB.`;

    return fullDescription.length <= 160
      ? fullDescription
      : `${searchName}: medianlønn ${formattedSalary} kr/mnd i ${dataYear}. Se årslønn og timelønn basert på tall fra SSB.`;
  }

  return `Se tilgjengelig statistikk fra SSB for ${normalizedName} og hvilke lønnstall som finnes for yrket.`;
}

function buildOccupationStructuredData(detail: OccupationDetailViewModel) {
  const seo = buildOccupationSeo(detail);
  const canonicalUrl = getAbsoluteUrl(detail.detailPage.href);
  const heroImages = getOccupationHeroImages(detail.detailPage.occupationCode);
  const datasetId = `${canonicalUrl}#dataset`;
  const webpageId = `${canonicalUrl}#webpage`;
  const breadcrumbId = `${canonicalUrl}#breadcrumb`;
  const distribution = detail.data.distribution;
  const variables = [
    isFiniteNumber(seo.medianMonthlySalary)
      ? {
          "@type": "PropertyValue",
          name: "Median månedslønn",
          value: seo.medianMonthlySalary,
          unitCode: "NOK",
          unitText: "kroner per måned",
        }
      : null,
    distribution?.periodLabel === seo.dataYear && isFiniteNumber(distribution?.total?.average)
      ? {
          "@type": "PropertyValue",
          name: "Gjennomsnittlig månedslønn",
          value: distribution.total.average,
          unitCode: "NOK",
          unitText: "kroner per måned",
        }
      : null,
  ].filter((variable): variable is NonNullable<typeof variable> => variable !== null);
  const dateModified = distribution?.updated ?? detail.data.medianBasicSalarySeries.updated;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Forside",
            item: getAbsoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Yrker",
            item: getAbsoluteUrl("/yrker"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: seo.searchName,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": webpageId,
        url: canonicalUrl,
        name: seo.title,
        description: seo.description,
        inLanguage: "nb-NO",
        image: getAbsoluteUrl(heroImages.desktop),
        breadcrumb: { "@id": breadcrumbId },
        mainEntity: { "@id": datasetId },
        ...(dateModified ? { dateModified } : {}),
      },
      {
        "@type": "Dataset",
        "@id": datasetId,
        name: `${seo.searchName} – lønnsstatistikk${seo.dataYear ? ` ${seo.dataYear}` : ""}`,
        description: seo.description,
        url: canonicalUrl,
        inLanguage: "nb-NO",
        identifier: detail.detailPage.occupationCode,
        creator: {
          "@type": "Organization",
          name: "Statistisk sentralbyrå",
          url: "https://www.ssb.no/",
        },
        publisher: {
          "@type": "Organization",
          name: siteConfig.name,
          url: getAbsoluteUrl("/"),
        },
        isBasedOn: "https://www.ssb.no/statbank/table/11418/",
        spatialCoverage: {
          "@type": "Country",
          name: "Norge",
        },
        ...(seo.dataYear ? { temporalCoverage: seo.dataYear } : {}),
        ...(dateModified ? { dateModified } : {}),
        ...(variables.length > 0 ? { variableMeasured: variables } : {}),
      },
    ],
  };
}

function isFiniteNumber(value?: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
