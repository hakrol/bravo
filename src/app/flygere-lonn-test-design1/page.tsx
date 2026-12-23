import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfessionDesignView } from "@/components/profession-design/profession-design-view";
import { isDevAreaAvailable } from "@/lib/dev-area";
import { getProfessionDesignData } from "@/lib/profession-design-data";
import { getProfessionDesignContent } from "@/lib/profession-design-content";

export const metadata: Metadata = isDevAreaAvailable() ? {
  title: "Lønnen til flygere – designprøve",
  description: "Designprøve for lønnsstatistikk om flygere, med medianlønn, lønnsfordeling og historisk utvikling fra SSB.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  alternates: { canonical: "/flygere-lonn-test-design1" },
  openGraph: { title: "Lønnen til flygere – designprøve", url: "/flygere-lonn-test-design1" },
} : {};

export default async function PilotSalaryDesignPage() {
  if (!isDevAreaAvailable()) notFound();

  const [data, relatedContent] = await Promise.all([
    getProfessionDesignData("flygere-lonn"),
    getProfessionDesignContent("flygere-lonn"),
  ]);
  if (!data) notFound();
  return <ProfessionDesignView data={data} relatedContent={relatedContent} />;
}
