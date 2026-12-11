import Link from "next/link";
import type { Metadata } from "next";
import { getLocalities } from "@/data/access";
import { localityStats } from "@/engine/summarise";
import { formatINR, formatINRCompact } from "@/lib/format";
import { EstimateForm } from "@/components/estimate-form";
import { Analytics } from "@/components/analytics";
import { WaitlistForm } from "@/components/waitlist-form";

export const metadata: Metadata = {
  title: "RentCheck — Is your rent fair?",
  description:
    "Check any flat's asking rent against real, dated rental observations. RentCheck tells you if it's a good deal, fair, or overpriced — in under 60 seconds.",
};

export default function HomePage() {
  const localities = getLocalities();
  const asOf = new Date().toISOString().slice(0, 10);

  const popular = localities.slice(0, 6).map((l) => {
    const stats = localityStats(l.id, asOf);
    const twoBhk = stats.byBhk.find((b) => b.bhk === 2);
    return {
      ...l,
      total: stats.total,
      twoBhkMedian: twoBhk?.median ?? null,
      lastObservedOn: stats.lastObservedOn,
    };
  });

  const totalObs = localities.reduce((sum, l) => sum + localityStats(l.id, asOf).total, 0);

  return (
    <>
      <Analytics />

      {/* ---------------- Hero ---------------- */}
      <section className="relative overflow-hidden">
        <div className="paper-grid absolute inset-0" aria-hidden="true" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(80% 60% at 50% 0%, rgba(247,245,239,0) 40%, #f7f5ef 100%)",
          }}
          aria-hidden="true"
        />
        <div className="wrap relative pb-10 pt-12 sm:pt-16">
          <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="rise">
              <span className="mascot-badge">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-pine text-white">
                  <HouseGlyph />
                </span>
                Rental price intelligence
              </span>

              <h1 className="h1 mt-5">
                Are you paying{" "}
                <span className="serif-it text-pine-3">too much rent?</span>
              </h1>
              <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-ink-2">
                Enter a flat and its asking rent. RentCheck compares it with{" "}
                <strong className="font-semibold text-ink">
                  {totalObs} dated rental observations
                </strong>{" "}
                across {localities.length} Pune localities and tells you —
                honestly — whether it&apos;s a good deal, fair, or overpriced.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/estimate" className="btn btn-primary">
                  Check my rent
                  <ArrowRight />
                </Link>
                <Link href="/rent/pune" className="btn btn-ghost">
                  Browse localities
                </Link>
              </div>

              <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-5">
                <Stat k="Cities live" v="Pune" />
                <Stat k="Rental observations" v={String(totalObs)} />
                <Stat k="Data since" v="Jan 2026" />
              </dl>
            </div>

            <div className="rise rise-1">
              <div className="mb-3 flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-sage" aria-hidden="true" />
                <span className="text-[0.8125rem] font-medium text-mut">
                  Try it — no signup, sixty seconds
                </span>
              </div>
              <EstimateForm
                localities={localities.map((l) => ({ id: l.id, name: l.name, slug: l.slug }))}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Popular localities ---------------- */}
      <section className="wrap mt-14 sm:mt-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Average rents · Pune</p>
            <h2 className="h2 mt-1.5">Where do you want to rent?</h2>
          </div>
          <Link href="/rent/pune" className="link-u hidden text-sm sm:block">
            All {localities.length} localities →
          </Link>
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {popular.map((l) => (
            <li key={l.id}>
              <Link
                href={`/rent/pune/${l.slug}`}
                className="card group flex h-full flex-col justify-between p-4 transition-all hover:-translate-y-0.5 hover:border-line-2 hover:shadow-lift"
              >
                <div>
                  <p className="text-[0.9375rem] font-bold tracking-tight text-ink">{l.name}</p>
                  <p className="mt-0.5 text-[0.72rem] text-mut">
                    {l.total} observations
                  </p>
                </div>
                <div className="mt-3">
                  {l.twoBhkMedian ? (
                    <>
                      <p className="text-lg font-bold tabular-nums text-pine">
                        {formatINRCompact(l.twoBhkMedian)}
                      </p>
                      <p className="text-[0.68rem] text-mut">2 BHK median</p>
                    </>
                  ) : (
                    <p className="text-[0.72rem] text-mut">Data building</p>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="wrap mt-16 sm:mt-24">
        <div className="grid items-start gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow">How it works</p>
            <h2 className="h2 mt-1.5">
              A fair rent, <span className="serif-it text-pine-3">not a guess</span>
            </h2>
            <p className="mt-3 max-w-[42ch] text-[0.9375rem] leading-relaxed text-ink-2">
              No black-box AI. We use a weighted median of real, dated rents
              adjusted for area, furnishing and parking — and we show you the
              exact observations behind every estimate.
            </p>
            <Link href="/how-it-works" className="link-u mt-4 inline-block text-sm">
              Read the full methodology →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                n: "01",
                t: "Real comparables, adjusted",
                d: "Each nearby rental is normalised to your flat's area and furnishing, so a bigger flat isn't compared raw against a smaller one.",
              },
              {
                n: "02",
                t: "Weighted for what matters",
                d: "Closer area, fresher observations and verified data count more. Older or unverified rents pull the estimate less.",
              },
              {
                n: "03",
                t: "A range, plus honesty",
                d: "You get a fair-rent range and a confidence score based on sample size and spread — never a single fake-precise number.",
              },
              {
                n: "04",
                t: "The why, not just the what",
                d: "Every report lists the comparable flats, their observation dates and verification status. Audit the math yourself.",
              },
            ].map((item) => (
              <div key={item.n} className="card p-5">
                <span className="text-[0.72rem] font-bold tracking-wider text-pine-3">{item.n}</span>
                <h3 className="mt-2 font-semibold text-ink">{item.t}</h3>
                <p className="mt-1.5 text-[0.875rem] leading-relaxed text-mut">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Example report strip ---------------- */}
      <section className="wrap mt-16 sm:mt-24">
        <div className="card overflow-hidden">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            <div className="bg-pine p-7 text-white sm:p-9">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-lime/90">
                Example report
              </p>
              <h3 className="mt-2 text-2xl font-bold tracking-tight">
                2 BHK, 860 sqft in Wakad
              </h3>
              <p className="mt-2 text-[0.9rem] leading-relaxed text-white/70">
                Semi-furnished · 2 baths · parking included · asking ₹29,000/mo
              </p>
              <div className="mt-6 flex items-baseline gap-3">
                <span className="text-4xl font-bold tabular-nums text-lime">+9.4%</span>
                <span className="text-sm text-white/60">vs fair rent</span>
              </div>
              <p className="mt-1 text-lg font-semibold">Slightly expensive</p>
              <Link
                href="/rent/pune/wakad"
                className="btn btn-lime btn-sm mt-6"
              >
                See Wakad rents → 
              </Link>
            </div>
            <div className="p-7 sm:p-9">
              <p className="font-semibold text-ink">Why this verdict?</p>
              <ul className="mt-4 space-y-3.5">
                {[
                  ["8 comparable flats", "in Wakad, 2 BHK, 720–980 sqft"],
                  ["Fair range ₹24,500 – ₹28,000", "weighted 25th–75th percentile"],
                  ["Confidence: high", "8+ comps, majority verified, tight spread"],
                  ["Negotiation room", "ask for ₹26–27k or one month rent-free"],
                ].map(([t, d]) => (
                  <li key={t} className="flex items-start gap-3">
                    <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime text-pine">
                      <TickGlyph />
                    </span>
                    <span>
                      <span className="block text-[0.9rem] font-semibold text-ink">{t}</span>
                      <span className="block text-[0.8125rem] text-mut">{d}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 rounded-lg border border-line bg-paper-2/70 px-3 py-2 text-[0.72rem] leading-relaxed text-mut">
                Illustrative example built from the current Wakad dataset.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Contribute + waitlist ---------------- */}
      <section className="wrap mt-16 sm:mt-24">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="card flex flex-col justify-between gap-6 p-7 sm:p-9">
            <div>
              <p className="eyebrow">Keep it honest</p>
              <h2 className="h2 mt-1.5 max-w-[24ch]">
                Renting right now? <span className="serif-it text-pine-3">Pay it forward.</span>
              </h2>
              <p className="mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-ink-2">
                Every verified observation makes the next renter&apos;s estimate
                sharper. It takes a minute and we never publish your name, phone
                or exact address.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/contribute" className="btn btn-primary">
                Share your rent
              </Link>
              <Link href="/how-it-works#data" className="btn btn-ghost">
                How we use data
              </Link>
            </div>
          </div>

          <div className="card p-7 sm:p-9">
            <p className="eyebrow">Coming soon</p>
            <h2 className="h3 mt-1.5">Rent alerts for new localities</h2>
            <p className="mt-2 text-[0.875rem] leading-relaxed text-mut">
              Pune is live today and more cities are on the way. Leave your
              email and we&apos;ll tell you when your city and locality are covered.
            </p>
            <div className="mt-4">
              <WaitlistForm
                localities={localities.map((l) => ({ id: l.id, name: l.name }))}
                compact
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- FAQ-ish trust block ---------------- */}
      <section className="wrap mt-16 sm:mt-24">
        <h2 className="h2 text-center">Questions renters actually ask</h2>
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {[
            {
              q: "How accurate are the estimates?",
              a: "They reflect the rents we've actually observed, with a visible sample size and confidence level. When the data is thin, we say so instead of pretending certainty.",
            },
            {
              q: "Where does the rental data come from?",
              a: "A mix of manually verified fieldwork and user-submitted observations. Each observation carries a date and a verification status you can inspect.",
            },
            {
              q: "Is this a property listing site?",
              a: "No. RentCheck doesn't sell properties or take broker commissions. It exists to answer one question: is this rent fair?",
            },
          ].map((f) => (
            <div key={f.q} className="card p-5">
              <h3 className="font-semibold text-ink">{f.q}</h3>
              <p className="mt-2 text-[0.875rem] leading-relaxed text-mut">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-[0.7rem] font-medium leading-tight text-mut">{k}</dt>
      <dd className="mt-0.5 text-xl font-bold tabular-nums tracking-tight text-ink">{v}</dd>
    </div>
  );
}

function HouseGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2 6.5 7 2l5 4.5V12H2V6.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function ArrowRight() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10m0 0L9 4m4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function TickGlyph() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="m2 6.5 2.5 2.5L10 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
