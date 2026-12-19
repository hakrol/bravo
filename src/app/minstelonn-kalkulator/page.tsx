import type { Metadata } from "next";
import Link from "next/link";
import { CalculatorCrossLinks } from "@/components/calculator-cross-links";
import { MinimumWageCalculator } from "@/components/minimum-wage-calculator-dashboard";
import { RentesjekkAd } from "@/components/rentesjekk-ad";
import { getAbsoluteUrl, siteConfig } from "@/lib/site-config";

const pathname = "/minstelonn-kalkulator";
const title = "Minstelønnskalkulator 2026 – finn din minstesats";
const description = "Finn lovfestet minstelønn i ti bransjer etter alder, fagbrev og erfaring. Beregn måneds- og årsbeløp og sammenlign med din egen timelønn.";

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: pathname },
  openGraph: { type: "website", locale: "nb_NO", url: pathname, siteName: siteConfig.name, title: `${title} | ${siteConfig.name}`, description },
  twitter: { card: "summary_large_image", title: `${title} | ${siteConfig.name}`, description },
};

const structuredData = {
  "@context": "https://schema.org", "@type": "WebApplication",
  name: "Minstelønnskalkulator 2026", description,
  applicationCategory: "FinanceApplication", operatingSystem: "Alle",
  isAccessibleForFree: true, url: getAbsoluteUrl(pathname), inLanguage: "nb-NO",
};

export default function MinimumWageCalculatorPage() {
  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#fbfaf7_0%,#f8f7f3_100%)] px-4 py-7 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-7">
        <header className="relative max-w-6xl pb-4 sm:pb-6">
          <p className="inline-flex rounded-full border border-[#3e7855] bg-[#f3f8f4] px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#184d31]">Lovfestede minstesatser · 2026</p>
          <h1 className="mt-5 text-[clamp(2.3rem,6vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#111714]">Minstelønnskalkulator 2026</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">Finn minstesatsen for arbeidet ditt ut fra bransje, alder og kvalifikasjoner. Se hva timelønnen tilsvarer per måned og år, og sammenlign med din egen lønn.</p>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500">Norge har ingen felles minstelønn. Kalkulatoren dekker de ti bransjene med allmenngjorte satser. <Link href="/minstelonn" className="font-semibold text-[#14532d] underline underline-offset-4">Les om minstelønn i Norge</Link>.</p>
        </header>
        <MinimumWageCalculator />
        <RentesjekkAd placement="calculator-after-tool" className="my-4" />
        <CalculatorCrossLinks currentHref={pathname} />
      </div>
    </main>
  );
}
