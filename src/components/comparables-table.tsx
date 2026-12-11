import { formatDate, formatINR, furnitureLabel, bhkLabel, relativeDays } from "@/lib/format";
import type { ComparableRow } from "@/types";

export function ComparablesTable({ rows }: { rows: ComparableRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line-2 bg-paper-2/50 p-6 text-center">
        <p className="font-medium text-ink-2">No comparable observations to show.</p>
        <p className="mt-1 text-sm text-mut">
          Help build the dataset for this locality by contributing a rent.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="table-clean w-full">
        <thead>
          <tr>
            <th>Property</th>
            <th className="hidden sm:table-cell">Carpet area</th>
            <th>Actual rent</th>
            <th className="hidden md:table-cell">Observed</th>
            <th>Source</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <span className="font-semibold text-ink">{bhkLabel(row.bhk)}</span>
                <span className="block text-[0.75rem] text-mut sm:hidden">
                  {row.carpetAreaSqft} sqft · {relativeDays(row.ageDays)}
                </span>
                <span className="hidden text-[0.75rem] text-mut sm:block">
                  {furnitureLabel(row.furnishing)}
                </span>
              </td>
              <td className="hidden sm:table-cell">
                <span className="font-medium tabular-nums">{row.carpetAreaSqft.toLocaleString("en-IN")} sqft</span>
                <span className="block text-[0.72rem] text-mut">≈ ₹{Math.round(row.monthlyRent / row.carpetAreaSqft)}/sqft</span>
              </td>
              <td>
                <span className="font-semibold tabular-nums text-ink">{formatINR(row.monthlyRent)}</span>
                <span className="block text-[0.72rem] text-mut">~{formatINR(row.adjustedRent)} adj.</span>
              </td>
              <td className="hidden md:table-cell">
                <span className="tabular-nums">{formatDate(row.observedOn)}</span>
                <span className="block text-[0.72rem] text-mut">{relativeDays(row.ageDays)}</span>
                {row.stale && (
                  <span className="mt-0.5 inline-block rounded bg-clay-2 px-1.5 py-0.5 text-[0.62rem] font-bold text-clay">
                    OLD DATA
                  </span>
                )}
              </td>
              <td>
                {row.verificationStatus === "verified" ? (
                  <span className="tag-verified">
                    <CheckIcon /> Verified
                  </span>
                ) : (
                  <span className="tag-unverified">
                    <ClockIcon /> Unverified
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="m2 6.5 2.5 2.5L10 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 3.8V6l1.6 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
