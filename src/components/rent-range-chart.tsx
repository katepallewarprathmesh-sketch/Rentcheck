import { formatINR, formatINRCompact } from "@/lib/format";
import type { EstimateSuccess } from "@/types";

/**
 * Rent-range chart: asking rent plotted against the estimated fair range.
 * Vertical bands keep every label on its own row so nothing collides at any
 * width. A screen-reader text equivalent follows the visual.
 */
export function RentRangeChart({ result }: { result: EstimateSuccess }) {
  const { rangeLow, rangeHigh, estimatedRent } = result;
  const askingRent = result.askingRent;

  const pad = Math.max((rangeHigh - rangeLow) * 0.4, estimatedRent * 0.05, 800);
  const rawMin = Math.min(rangeLow, askingRent) - pad;
  const rawMax = Math.max(rangeHigh, askingRent) + pad;
  const axisMin = Math.max(0, Math.floor(rawMin / 1000) * 1000);
  const axisMax = Math.ceil(rawMax / 1000) * 1000;
  const span = Math.max(axisMax - axisMin, 1);

  const pos = (v: number) => ((v - axisMin) / span) * 100;
  const clamp = (n: number) => Math.min(97, Math.max(3, n));

  const estPos = clamp(pos(estimatedRent));
  const loPos = clamp(pos(rangeLow));
  const hiPos = clamp(pos(rangeHigh));
  const askPos = clamp(pos(askingRent));

  const askLabelRight = askPos < 62;
  const estLabelShift =
    Math.abs(estPos - loPos) < 12
      ? "translateX(28%)"
      : Math.abs(estPos - hiPos) < 12
        ? "translateX(-72%)"
        : "translateX(-50%)";

  return (
    <figure>
      <div className="relative select-none">
        <div className="relative h-[9.5rem]">
          {/* Fair range band */}
          <div
            className="absolute top-11 h-8 rounded-lg border border-pine-3/25 bg-lime/75"
            style={{ left: `${loPos}%`, width: `${Math.max(hiPos - loPos, 1.5)}%` }}
            aria-hidden="true"
          />
          <div className="absolute top-9 h-12 w-px bg-pine-3/60" style={{ left: `${loPos}%` }} aria-hidden="true" />
          <div className="absolute top-9 h-12 w-px bg-pine-3/60" style={{ left: `${hiPos}%` }} aria-hidden="true" />

          {/* Estimated fair rent marker */}
          <div className="absolute top-2 flex -translate-x-1/2 flex-col items-center" style={{ left: `${estPos}%` }}>
            <span className="rounded-md bg-pine px-2 py-1 text-[0.7rem] font-bold whitespace-nowrap text-white shadow-sm">
              {formatINR(estimatedRent)}
            </span>
            <span className="h-3 w-0.5 bg-pine/70" aria-hidden="true" />
          </div>

          {/* Range value labels */}
          <div className="absolute top-[5.6rem] -translate-x-1/2" style={{ left: `${loPos}%` }}>
            <span className="text-[0.68rem] font-medium whitespace-nowrap text-mut">{formatINR(rangeLow)}</span>
          </div>
          <div className="absolute top-[5.6rem] -translate-x-1/2" style={{ left: `${hiPos}%` }}>
            <span className="text-[0.68rem] font-medium whitespace-nowrap text-mut">{formatINR(rangeHigh)}</span>
          </div>
          <div className="absolute top-[5.6rem]" style={{ left: `${(loPos + hiPos) / 2}%`, transform: estLabelShift }}>
            <span className="text-[0.68rem] font-semibold whitespace-nowrap text-pine">fair range</span>
          </div>

          {/* Baseline */}
          <div className="absolute top-[7rem] left-0 right-0 h-px bg-line-2" aria-hidden="true" />

          {/* Asking rent marker */}
          <div
            className="absolute top-[7rem] z-10 h-5 w-[3px] rounded-full bg-terra"
            style={{ left: `${askPos}%`, transform: "translateX(-50%)" }}
            aria-hidden="true"
          />
          <div
            className={`absolute top-[7.15rem] z-10 whitespace-nowrap ${askLabelRight ? "pl-1.5" : "pr-1.5"}`}
            style={askLabelRight ? { left: `${askPos}%` } : { left: `${askPos}%`, transform: "translateX(-100%)" }}
          >
            <span className="inline-flex items-baseline gap-1.5 rounded-md bg-terra px-2 py-1 text-[0.7rem] font-bold text-white shadow-sm">
              Asking {formatINR(askingRent)}
            </span>
          </div>
        </div>

        {/* Axis */}
        <div className="mt-2 flex justify-between border-t border-line-2 pt-1.5 text-[0.68rem] font-medium text-mut">
          <span>{formatINRCompact(axisMin)}</span>
          <span className="hidden sm:inline">monthly rent</span>
          <span>{formatINRCompact(axisMax)}</span>
        </div>
      </div>

      <figcaption className="sr-only">
        Estimated fair rent is {formatINR(estimatedRent)} per month, with a fair range of {formatINR(rangeLow)} to{" "}
        {formatINR(rangeHigh)}. The asking rent is {formatINR(askingRent)}, which is{" "}
        {result.differencePercent > 0 ? "above" : result.differencePercent < 0 ? "below" : "level with"} the estimate by{" "}
        {Math.abs(result.differencePercent).toFixed(1)} percent.
      </figcaption>
    </figure>
  );
}
