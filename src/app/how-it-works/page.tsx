import type { Metadata } from "next";
import Link from "next/link";
import { ENGINE } from "@/engine/config";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "How estimates work — methodology and limits",
  description:
    "How RentCheck calculates a fair rent: comparable observations, area and furnishing adjustments, weighted medians, ranges and confidence. No black boxes.",
  alternates: { canonical: "/how-it-works" },
};

export default function HowItWorksPage() {
  return (
    <>
      <Analytics />
      <article className="wrap max-w-3xl py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[0.8125rem] text-mut">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-2">How it works</span>
        </nav>

        <p className="eyebrow">Methodology</p>
        <h1 className="h2 mt-1.5">
          A fair rent, <span className="serif-it text-pine-3">not a guess</span>
        </h1>
        <p className="mt-3 text-[1rem] leading-relaxed text-ink-2">
          Every estimate on RentCheck comes from actual rents paid in the same
          locality — not asking prices scraped from listing portals, and not an
          AI black box. This page explains the whole calculation, including where
          it can be wrong.
        </p>

        <div className="prose-rc mt-10 space-y-10">
          <section aria-labelledby="step-1">
            <h2 id="step-1" className="h3">1. Find comparables</h2>
            <p className="mt-2 text-[0.9375rem]">
              We start with all rental observations in the same locality and BHK
              configuration as your flat. Observation data includes carpet area,
              furnishing, parking, monthly rent and the date the rent was
              observed. Rejected observations are never used.
            </p>
          </section>

          <section aria-labelledby="step-2">
            <h2 id="step-2" className="h3">2. Adjust for what differs</h2>
            <p className="mt-2 text-[0.9375rem]">
              A 950 sqft flat isn&apos;t directly comparable to a 700 sqft one, so
              every observation is normalised to your flat before comparison:
            </p>
            <ul className="mt-3 space-y-2 text-[0.9375rem]">
              <li className="flex gap-2.5">
                <Dot />
                <span>
                  <strong className="font-semibold text-ink">Carpet area</strong> — rent
                  scales with area at power {ENGINE.areaExponent}, not linearly. This
                  reflects how market rents actually vary with size.
                </span>
              </li>
              <li className="flex gap-2.5">
                <Dot />
                <span>
                  <strong className="font-semibold text-ink">Furnishing</strong> — fully
                  furnished is adjusted up ~12%, unfurnished down ~12%, relative to
                  semi-furnished.
                </span>
              </li>
              <li className="flex gap-2.5">
                <Dot />
                <span>
                  <strong className="font-semibold text-ink">Parking</strong> — for your
                  flat&apos;s parking status, comparables are adjusted by a small
                  premium (~3.5%) reflecting real market behaviour.
                </span>
              </li>
            </ul>
          </section>

          <section aria-labelledby="step-3">
            <h2 id="step-3" className="h3">3. Weight what&apos;s more reliable</h2>
            <p className="mt-2 text-[0.9375rem]">
              Not every comparable counts the same:
            </p>
            <ul className="mt-3 space-y-2 text-[0.9375rem]">
              <li className="flex gap-2.5">
                <Dot />
                <span><strong className="font-semibold text-ink">Closer area</strong> counts more than a distant match.</span>
              </li>
              <li className="flex gap-2.5">
                <Dot />
                <span><strong className="font-semibold text-ink">Fresher observations</strong> count more — weight halves each year of age.</span>
              </li>
              <li className="flex gap-2.5">
                <Dot />
                <span><strong className="font-semibold text-ink">Verified observations</strong> count fully; user-submitted ones count partially until reviewed.</span>
              </li>
            </ul>
          </section>

          <section aria-labelledby="step-4">
            <h2 id="step-4" className="h3">4. Calculate a range, not a number</h2>
            <p className="mt-2 text-[0.9375rem]">
              The fair rent is the weighted median of adjusted comparables. The
              fair range spans the weighted 25th–75th percentile, widened to at
              least ±10% so a single outlier can&apos;t make the range look falsely
              precise.
            </p>
          </section>

          <section aria-labelledby="step-5">
            <h2 id="step-5" className="h3">5. Compare and classify</h2>
            <p className="mt-2 text-[0.9375rem]">
              We compare the asking rent with the estimated fair rent and classify
              the difference:
            </p>
            <div className="mt-3 overflow-hidden rounded-xl border border-line">
              <table className="table-clean w-full">
                <thead>
                  <tr><th>Difference vs fair rent</th><th>Verdict</th></tr>
                </thead>
                <tbody>
                  {[
                    ["-15% or more below", "Below estimated market"],
                    ["-15% to -5%", "Good deal"],
                    ["-5% to +5%", "Fair price"],
                    ["+5% to +15%", "Slightly expensive"],
                    ["+15% to +25%", "Overpriced"],
                    ["More than +25%", "Significantly overpriced"],
                  ].map(([range, verdict]) => (
                    <tr key={verdict}>
                      <td className="tabular-nums">{range}</td>
                      <td className="font-medium text-ink">{verdict}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="confidence" id="confidence">
            <h2 id="confidence" className="h3">Confidence and honesty</h2>
            <p className="mt-2 text-[0.9375rem]">
              We take a confidence level seriously because pretending precision is
              dishonest:
            </p>
            <div className="mt-3 space-y-2.5">
              {[
                ["Low", "Fewer than five comparables, or a very wide spread. Treat as an indication only.", "bg-terra"],
                ["Medium", "A reasonable sample with some spread or unverified data.", "bg-clay"],
                ["High", "Eight or more comparables, mostly verified, tightly clustered.", "bg-sage"],
              ].map(([level, description, dot]) => (
                <div key={level as string} className="flex items-start gap-3 rounded-lg border border-line bg-paper-2/50 px-4 py-3">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
                  <div>
                    <p className="text-[0.875rem] font-semibold text-ink">{level as string} confidence</p>
                    <p className="text-[0.8125rem] text-mut">{description as string}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[0.9375rem]">
              When the data can&apos;t support an estimate at all, we say so and
              don&apos;t invent a number — the estimator returns an explicit
              &ldquo;insufficient data&rdquo; result instead.
            </p>
          </section>

          <section aria-labelledby="data" id="data">
            <h2 id="data" className="h3">Where the data comes from</h2>
            <p className="mt-2 text-[0.9375rem]">
              Two sources: (1) carefully collected fieldwork where we record real
              rents with their dates, and (2) anonymous contributions from renters
              like you. Every observation carries a date and a verification status
              that&apos;s visible in every report. We never present unverified data
              as verified, and stale observations are flagged rather than silently
              dropped.
            </p>
          </section>

          <section aria-labelledby="limits">
            <h2 id="limits" className="h3">What this is not</h2>
            <div className="mt-2 rounded-xl border border-clay/30 bg-clay-2 px-5 py-4">
              <ul className="space-y-2 text-[0.9rem] leading-relaxed text-[#6d5417]">
                <li>It is not a valuation of a specific property. Two 2 BHKs in the same building can rent differently based on floor, view, upkeep and landlord quirks.</li>
                <li>It is not financial, legal or contractual advice.</li>
                <li>It cannot predict what a particular landlord will accept.</li>
                <li>It is not comprehensive — we cover a subset of localities and configurations with enough data. Pune is our launch city.</li>
              </ul>
            </div>
          </section>
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/estimate" className="btn btn-primary">Check a rent now</Link>
          <Link href="/contribute" className="btn btn-ghost">Contribute a rent</Link>
        </div>
      </article>
    </>
  );
}

function Dot() {
  return <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-pine-3" aria-hidden="true" />;
}
