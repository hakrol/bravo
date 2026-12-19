import Link from "next/link";

export function MinimumWageCalculatorLink() {
  return (
    <aside className="mx-auto my-7 flex w-full max-w-[1000px] flex-col items-start gap-4 rounded-[14px] border border-[#c8ddcd] bg-[#f0f7f1] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div><h2 className="text-lg font-bold tracking-tight text-[#184d31]">Finn din minstesats</h2><p className="mt-1 text-sm leading-6 text-slate-600">Velg bransje, alder og kvalifikasjoner, og sammenlign med din egen timelønn.</p></div>
      <Link href="/minstelonn-kalkulator" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[7px] bg-[#14532d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0e3f27] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#14532d]">Åpne minstelønnskalkulatoren <span aria-hidden="true">→</span></Link>
    </aside>
  );
}
