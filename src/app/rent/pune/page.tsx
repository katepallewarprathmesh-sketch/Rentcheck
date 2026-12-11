import type { Metadata } from "next";
import Link from "next/link";
import { getLocalities } from "@/data/access";
import { localityStats } from "@/engine/summarise";
import { formatINR, formatDate } from "@/lib/format";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "Rent in Pune — compare average rents by locality",
  description:
    "Average rent by locality in Pune: Baner, Wakad, Hinjewadi, Kothrud, Viman Nagar, Kharadi and more. Check whether your asking rent is fair using real, dated rental observations.",
  alternates: { canonical: "/rent/pune" },
};

export default function PuneIndexPage() {
  const asOf = new Date().toISOString().slice(0, 10);
  const localities = getLocalities().map((l) => ({ ...l, stats: localityStats(l.id, asOf) }));

  return (
    <>
      <Analytics />
      <div className="wrap py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[0.8125rem] text-mut">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-2">Pune</span>
        </nav>

        <p className="eyebrow">Pune rental market</p>
        <h1 className="h2 mt-1.5">Rent in Pune, locality by locality</h1>
        <p className="mt-2 max-w-[58ch] text-[0.9375rem] leading-relaxed text-ink-2">
          RentCheck covers {localities.length} Pune localities with{" "}
          {localities.reduce((s, l) => s + l.stats.total, 0)} dated rental
          observations. Open a locality to see BHK-wise median rents, the fair
          range for each configuration, and a calculator to check any asking
          price against them.
        </p>

        <div className="mt-8 overflow-hidden card">
          <div className="overflow-x-auto">
            <table className="table-clean w-full">
              <thead>
                <tr>
                  <th>Locality</th>
                  <th>1 BHK</th>
                  <th>2 BHK</th>
                  <th>3 BHK</th>
                  <th className="hidden sm:table-cell">Observations</th>
                  <th className="hidden md:table-cell">Last updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {localities.map((l) => {
                  const one = l.stats.byBhk.find((b) => b.bhk === 1);
                  const two = l.stats.byBhk.find((b) => b.bhk === 2);
                  const three = l.stats.byBhk.find((b) => b.bhk === 3);
                  return (
                    <tr key={l.id} className="transition-colors hover:bg-paper-2/50">
                      <td>
                        <Link href={`/rent/pune/${l.slug}`} className="font-semibold text-ink hover:text-pine-3">
                          {l.name}
                        </Link>
                      </td>
                      <td className="tabular-nums">{one ? formatINR(one.median) : "—"}</td>
                      <td className="tabular-nums font-medium">{two ? formatINR(two.median) : "—"}</td>
                      <td className="tabular-nums">{three ? formatINR(three.median) : "—"}</td>
                      <td className="hidden tabular-nums sm:table-cell">{l.stats.total}</td>
                      <td className="hidden text-[0.8125rem] text-mut md:table-cell">
                        {l.stats.lastObservedOn ? formatDate(l.stats.lastObservedOn) : "—"}
                      </td>
                      <td className="text-right">
                        <Link href={`/rent/pune/${l.slug}`} className="text-[0.8125rem] font-semibold text-pine-3 hover:underline">
                          View →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-3 text-[0.72rem] text-mut">
            Median of verified and pending observations per configuration. Figures
            are indicative monthly rents, not asking prices.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="card p-6">
            <h2 className="h3">Not sure where you&apos;ll land?</h2>
            <p className="mt-1.5 text-[0.875rem] leading-relaxed text-mut">
              Put in the flat you&apos;re looking at and we&apos;ll tell you if the
              asking rent is fair for that locality — good deal, fair, or
              overpriced.
            </p>
            <Link href="/estimate" className="btn btn-primary btn-sm mt-4">
              Check a rent
            </Link>
          </div>
          <div className="card p-6">
            <h2 className="h3">Know a real rent?</h2>
            <p className="mt-1.5 text-[0.875rem] leading-relaxed text-mut">
              What you&apos;re actually paying is the most useful data point we can
              get. Add it anonymously — it improves the estimate for everyone in
              your locality.
            </p>
            <Link href="/contribute" className="btn btn-ghost btn-sm mt-4">
              Contribute
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
