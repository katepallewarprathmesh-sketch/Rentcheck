import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getReport } from "@/lib/db";
import { getLocalityById } from "@/data/access";
import { CONFIDENCE_COPY } from "@/engine/config";
import { formatINR, formatDate, bhkLabel, furnitureLabel } from "@/lib/format";
import { VerdictCard } from "@/components/verdict";
import { RentRangeChart } from "@/components/rent-range-chart";
import { ComparablesTable } from "@/components/comparables-table";
import { FeedbackWidget } from "@/components/feedback-widget";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "Your rent report",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();

  const { input, result } = report;
  const locality = getLocalityById(input.localityId);
  const localityName = locality?.name ?? "your locality";

  const askingRent = result.askingRent ?? input.askingRent;
  const perSqft = Math.round(askingRent / input.carpetAreaSqft);

  const warnings = result.warnings;

  return (
    <>
      <Analytics />
      <div className="wrap py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[0.8125rem] text-mut">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/rent/pune" className="hover:text-ink">Pune</Link>
          {locality && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/rent/pune/${locality.slug}`} className="hover:text-ink">
                {locality.name}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-ink-2">Report</span>
        </nav>

        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="eyebrow">Your rental price report</p>
          <span className="text-[0.72rem] text-mut">
            Generated {formatDate(report.createdAt.slice(0, 10))}
          </span>
        </div>

        {/* Verdict */}
        <VerdictCard
          classification={result.classification}
          differencePercent={result.differencePercent}
          localityName={localityName}
        />

        {/* Main grid */}
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          {/* Chart + numbers */}
          <div className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="h3">Asking rent vs. fair range</h2>
                <p className="mt-0.5 text-sm text-mut">
                  {bhkLabel(input.bhk)} · {input.carpetAreaSqft} sqft ·{" "}
                  {furnitureLabel(input.furnishing)} · {localityName}
                </p>
              </div>
              <span className="chip" title={CONFIDENCE_COPY[result.confidence]}>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    result.confidence === "high"
                      ? "bg-sage"
                      : result.confidence === "medium"
                        ? "bg-clay"
                        : "bg-terra"
                  }`}
                  aria-hidden="true"
                />
                {result.confidence} confidence
              </span>
            </div>

            <div className="mt-4">
              <RentRangeChart result={result} />
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-4">
              <Metric label="Asking rent" value={formatINR(askingRent)} sub={`≈ ₹${perSqft}/sqft`} tone="terra" />
              <Metric label="Fair rent" value={formatINR(result.estimatedRent)} sub="weighted median" tone="pine" />
              <Metric
                label="Fair range"
                value={`${formatINR(result.rangeLow)}–`}
                value2={formatINR(result.rangeHigh)}
                sub="25th–75th pct"
                tone="ink"
              />
            </div>
          </div>

          {/* Confidence + data */}
          <div className="space-y-5">
            <div className="card p-5">
              <h2 className="h3">How sure are we?</h2>
              <p className="mt-1 text-sm text-ink-2">{CONFIDENCE_COPY[result.confidence]}</p>
              <dl className="mt-4 space-y-2.5">
                <Row k="Comparable flats" v={String(result.comparableCount)} />
                <Row k="Verified observations" v={`${result.verifiedCount} of ${result.comparableCount}`} />
                <Row k="Most recent observation" v={formatDate(result.lastObservedOn)} />
                <Row k="Data as of" v={formatDate(result.asOf)} />
              </dl>
              <Link
                href="/how-it-works#confidence"
                className="link-u mt-4 inline-block text-[0.8125rem]"
              >
                What confidence means →
              </Link>
            </div>

            {warnings.length > 0 && (
              <div
                className="rounded-2xl border border-clay/30 bg-clay-2 p-5"
                role="note"
                aria-label="Data caveats"
              >
                <p className="flex items-center gap-2 text-[0.8125rem] font-bold text-clay">
                  <WarnGlyph /> Worth knowing
                </p>
                <ul className="mt-2 space-y-2">
                  {warnings.map((w) => (
                    <li key={w.code} className="text-[0.8125rem] leading-relaxed text-[#6d5417]">
                      {w.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Negotiation guidance */}
        <div className="mt-5 card overflow-hidden">
          <div className="border-b border-line bg-paper-2/60 px-5 py-3.5 sm:px-7">
            <h2 className="font-semibold text-ink">What to do with this</h2>
          </div>
          <div className="grid gap-0 sm:grid-cols-3">
            <NegotiationTile
              title="If you want the flat"
              body={negotiationAdvice(result.differencePercent, "move")}
              icon="→"
            />
            <NegotiationTile
              title="If the landlord won't budge"
              body={negotiationAdvice(result.differencePercent, "walk")}
              icon="⇄"
            />
            <NegotiationTile
              title="Check before you sign"
              body="Confirm what the rent excludes: maintenance, water, society charges, brokerage. A 'fair' base rent can hide ₹3–4k of extras."
              icon="✓"
              last
            />
          </div>
        </div>

        {/* Comparables */}
        <div className="mt-5 card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7">
            <div>
              <h2 className="font-semibold text-ink">Comparable rental observations</h2>
              <p className="mt-0.5 text-[0.8125rem] text-mut">
                The {result.comparables.length} closest matches that shaped your estimate, most similar first.
              </p>
            </div>
            <Link href="/contribute" className="btn btn-ghost btn-sm">
              + Add a rent
            </Link>
          </div>
          <div className="px-2 pb-2 sm:px-4">
            <ComparablesTable rows={result.comparables} />
          </div>
          <div className="border-t border-line px-5 py-3 sm:px-7">
            <p className="text-[0.72rem] leading-relaxed text-mut">
              &ldquo;Adj.&rdquo; shows each rent normalised to your flat&apos;s
              area, furnishing and parking. &ldquo;Unverified&rdquo; observations
              are user-submitted and weighted lower. We never publish submitter
              identities.
            </p>
          </div>
        </div>

        {/* Feedback + CTA */}
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <FeedbackWidget reportId={id} />
          <div className="card flex flex-col justify-between gap-4 bg-pine p-5 text-white sm:p-6">
            <div>
              <h2 className="font-semibold text-white">Know someone hunting for a flat?</h2>
              <p className="mt-1 text-sm leading-relaxed text-white/70">
                Send them this estimator link. It works in any Pune locality we
                cover, no signup needed.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/estimate" className="btn btn-lime btn-sm">Check another flat</Link>
              <Link href="/contribute" className="btn btn-sm border border-white/25 text-white hover:bg-white/10">
                Contribute a rent
              </Link>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-[0.72rem] leading-relaxed text-mut">
          This is a market estimate based on comparable observations, not a
          valuation of this specific property. RentCheck is not a broker and
          takes no commission. Estimates can be wrong — verify before paying.
        </p>
      </div>
    </>
  );
}

function negotiationAdvice(diff: number, mode: "move" | "walk"): string {
  if (mode === "move") {
    if (diff > 15)
      return "Lead with the comparables: similar flats rent ₹3–5k less nearby. Offer the low end of the fair range, in writing, and be ready to walk.";
    if (diff > 5)
      return "Use the fair range as your anchor. Ask for the gap — usually one to two months of rent spread over the year — or the parking/maintenance waiver.";
    if (diff >= -5)
      return "The rent is fair, so negotiate on terms instead: deposit size, painting before move-in, or a locked-in rent for two years.";
    return "You're already below market. Move quickly, and get the deal in writing before it's gone — but still verify the flat in person.";
  }
  if (diff > 15)
    return "You have strong grounds to negotiate or keep looking. Unverified data can distort the estimate — but if 8+ comps agree, your frustration is measurable.";
  if (diff > 5)
    return "Reasonable landlords respond to data. Share the observation range politely; if it stays firm, ask what justifies the premium.";
  if (diff >= -5)
    return "Not much room here. If you want the flat, offer goodwill on deposit or a longer lease instead of cutting rent.";
  return "The price is in your favour. Prioritise paperwork and move-in condition over squeezing further.";
}

function Metric({
  label,
  value,
  value2,
  sub,
  tone,
}: {
  label: string;
  value: string;
  value2?: string;
  sub: string;
  tone: string;
}) {
  const cls =
    tone === "terra" ? "text-terra" : tone === "pine" ? "text-pine" : "text-ink";
  return (
    <div>
      <p className="text-[0.7rem] font-medium text-mut">{label}</p>
      <p className={`mt-0.5 text-lg font-bold tabular-nums tracking-tight sm:text-xl ${cls}`}>
        {value}
        {value2 && <span className="block text-[0.9rem] sm:inline sm:text-lg">{value2}</span>}
      </p>
      <p className="text-[0.68rem] text-mut">{sub}</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <dt className="text-mut">{k}</dt>
      <dd className="font-semibold text-ink">{v}</dd>
    </div>
  );
}

function NegotiationTile({
  title,
  body,
  icon,
  last,
}: {
  title: string;
  body: string;
  icon: string;
  last?: boolean;
}) {
  return (
    <div className={`p-5 sm:p-6 ${last ? "" : "border-b border-line sm:border-b-0 sm:border-r"}`}>
      <p className="flex items-center gap-2 text-sm font-bold text-ink">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-lime-2 text-pine" aria-hidden="true">
          {icon}
        </span>
        {title}
      </p>
      <p className="mt-2 text-[0.875rem] leading-relaxed text-mut">{body}</p>
    </div>
  );
}

function WarnGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5 14.5 13.5h-13L8 2.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8 6.5V9M8 11.5h.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
