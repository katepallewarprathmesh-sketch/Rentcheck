import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocalities, getLocalityBySlug } from "@/data/access";
import { localityStats, isFresh } from "@/engine/summarise";
import { formatINR, formatDate, furnishingLabel } from "@/lib/format";
import { EstimateForm } from "@/components/estimate-form";
import { Analytics } from "@/components/analytics";

interface Props {
  params: Promise<{ locality: string }>;
}

export function generateStaticParams() {
  return getLocalities().map((l) => ({ locality: l.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locality } = await params;
  const loc = getLocalityBySlug(locality);
  if (!loc) return { title: "Locality not found" };

  const stats = localityStats(loc.id, new Date().toISOString().slice(0, 10));
  const twoBhk = stats.byBhk.find((b) => b.bhk === 2);

  return {
    title: `Average Rent in ${loc.name}, Pune${twoBhk ? ` — 2 BHK ≈ ${formatINR(twoBhk.median)}/mo` : ""}`,
    description: `Compare rental prices in ${loc.name}, Pune. See BHK-wise median rents from ${stats.total} dated observations and check whether your asking rent is fair.`,
    alternates: { canonical: `/rent/pune/${loc.slug}` },
    openGraph: {
      title: `Average rent in ${loc.name}, Pune — RentCheck`,
      description: `2 BHKs in ${loc.name} rent for about ${twoBhk ? formatINR(twoBhk.median) : "—"} a month. Check any asking rent against the local fair range.`,
    },
  };
}

export default async function LocalityPage({ params }: Props) {
  const { locality } = await params;
  const loc = getLocalityBySlug(locality);
  if (!loc) notFound();

  const asOf = new Date().toISOString().slice(0, 10);
  const stats = localityStats(loc.id, asOf);
  const fresh = isFresh(stats.lastObservedOn, asOf);
  const twoBhk = stats.byBhk.find((b) => b.bhk === 2);
  const localities = getLocalities();

  const faqs = [
    twoBhk && {
      q: `What is the average rent for a 2 BHK in ${loc.name}?`,
      a: `Based on ${twoBhk.count} observations, a 2 BHK in ${loc.name} typically rents for ${formatINR(twoBhk.low)}–${formatINR(twoBhk.high)} per month, with a median around ${formatINR(twoBhk.median)}.`,
    },
    {
      q: `Is rent in ${loc.name} expensive compared to other Pune localities?`,
      a: `It depends on the configuration and furnishing. Use the table above to compare, or run the calculator — it adjusts for area and furnishing so the comparison is like-for-like.`,
    },
    {
      q: `How current is the data for ${loc.name}?`,
      a: `The most recent observation for ${loc.name} is from ${stats.lastObservedOn ? formatDate(stats.lastObservedOn) : "—"}. ${fresh ? "The data is current." : "Some observations are older than nine months — treat the figures as indicative."}`,
    },
    {
      q: `Is my landlord's asking rent fair?`,
      a: `That's exactly what RentCheck answers. Enter your flat's details and asking rent; we compare it to comparable observations and give you a verdict with a confidence level.`,
    },
  ].filter(Boolean) as { q: string; a: string }[];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <Analytics />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="wrap py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[0.8125rem] text-mut">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/rent/pune" className="hover:text-ink">Pune</Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-2">{loc.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="eyebrow">Pune · {stats.total} observations</p>
            <h1 className="h2 mt-1.5">Average rent in {loc.name}</h1>
            <p className="mt-3 max-w-[58ch] text-[0.9375rem] leading-relaxed text-ink-2">
              {loc.intro}
            </p>

            {twoBhk && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="chip !border-pine/20 !bg-pine !text-white">
                  2 BHK median {formatINR(twoBhk.median)}
                </span>
                <span className={`chip ${fresh ? "!text-sage" : "!text-clay"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${fresh ? "bg-sage" : "bg-clay"}`} aria-hidden="true" />
                  {fresh ? "Current data" : "Older data"}
                </span>
                <span className="chip">Last observed {stats.lastObservedOn ? formatDate(stats.lastObservedOn) : "—"}</span>
              </div>
            )}

            {/* BHK table */}
            <div className="mt-7 card overflow-hidden">
              <div className="border-b border-line px-5 py-3.5">
                <h2 className="font-semibold text-ink">Rent by configuration</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="table-clean w-full">
                  <thead>
                    <tr>
                      <th>Configuration</th>
                      <th>Typical range</th>
                      <th>Median</th>
                      <th className="hidden sm:table-cell">Obs.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.byBhk.map((b) => (
                      <tr key={b.bhk}>
                        <td className="font-semibold text-ink">{b.bhk} BHK</td>
                        <td className="tabular-nums">
                          {formatINR(b.low)} – {formatINR(b.high)}
                        </td>
                        <td className="font-semibold tabular-nums">{formatINR(b.median)}</td>
                        <td className="hidden tabular-nums sm:table-cell">{b.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-line px-5 py-3 text-[0.72rem] text-mut">
                Range = 25th–75th percentile of observed monthly rents. These are
                actual rents paid, not portal asking prices.
              </p>
            </div>

            {/* Furnishing comparison */}
            {stats.byFurnishing.length > 1 && (
              <div className="mt-4 card p-5">
                <h2 className="font-semibold text-ink">Does furnishing matter here?</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {stats.byFurnishing.map((f) => (
                    <div key={f.furnishing} className="rounded-lg border border-line bg-paper-2/50 px-3 py-2.5">
                      <p className="text-[0.7rem] font-medium text-mut">{furnishingLabel(f.furnishing)}</p>
                      <p className="text-[0.95rem] font-bold tabular-nums text-ink">{formatINR(f.median)}</p>
                      <p className="text-[0.66rem] text-mut">{f.count} obs.</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[0.75rem] leading-relaxed text-mut">
                  All configurations combined. Fully furnished homes can carry a
                  10–15% premium; the estimator adjusts for this automatically.
                </p>
              </div>
            )}
          </div>

          {/* Sticky estimator */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="mb-3 flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-sage" aria-hidden="true" />
              <p className="text-[0.8125rem] font-medium text-mut">
                Checking a flat in {loc.name}?
              </p>
            </div>
            <EstimateForm
              localities={localities.map((l) => ({ id: l.id, name: l.name, slug: l.slug }))}
              initialLocalitySlug={loc.slug}
            />
          </div>
        </div>

        {/* FAQ */}
        <section className="mt-14 max-w-3xl" aria-labelledby="faq">
          <h2 id="faq" className="h2">Frequently asked</h2>
          <div className="mt-5 divide-y divide-line rounded-2xl border border-line bg-card">
            {faqs.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="shrink-0 text-mut transition-transform group-open:rotate-45" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-2 max-w-[62ch] text-[0.9rem] leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 text-[0.75rem] text-mut">
            Methodology, adjustment details and confidence scoring are explained in{" "}
            <Link href="/how-it-works" className="link-u">how estimates work</Link>.
          </p>
        </section>

        {/* Other localities */}
        <section className="mt-12">
          <h2 className="h3">Other Pune localities</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {localities
              .filter((l) => l.slug !== loc.slug)
              .map((l) => (
                <li key={l.id}>
                  <Link href={`/rent/pune/${l.slug}`} className="chip transition-colors hover:border-pine-3 hover:text-pine-3">
                    {l.name} rents
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </>
  );
}
