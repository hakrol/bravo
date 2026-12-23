import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProfessionDesignView } from "@/components/profession-design/profession-design-view";
import { isDevAreaAvailable } from "@/lib/dev-area";
import { getOccupationDetailViewModelBySlug } from "@/lib/occupation-detail-view-models";
import { getProfessionDesignContent } from "@/lib/profession-design-content";
import { getProfessionDesignData } from "@/lib/profession-design-data";

type ProfessionDesignPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProfessionDesignPageProps): Promise<Metadata> {
  if (!isDevAreaAvailable()) notFound();

  const { slug } = await params;
  const detail = await getOccupationDetailViewModelBySlug(slug);
  if (!detail) notFound();

  const occupationLabel = detail.detailPage.label.toLocaleLowerCase("nb-NO");
  const title = `Lønnen til ${occupationLabel} – designprøve`;
  const description = `Designprøve for lønnsstatistikk om ${occupationLabel}, med medianlønn, lønnsfordeling og historisk utvikling fra SSB.`;
  const url = `/yrke-test-design1/${slug}`;

  return {
    title,
    description,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
    alternates: { canonical: url },
    openGraph: { title, description, url },
  };
}

export default async function ProfessionDesignPage({ params }: ProfessionDesignPageProps) {
  if (!isDevAreaAvailable()) notFound();

  await connection();
  const { slug } = await params;
  const data = await getProfessionDesignData(slug);
  if (!data) notFound();
  const relatedContent = await getProfessionDesignContent(slug);

  return <ProfessionDesignView data={data} relatedContent={relatedContent} />;
}
