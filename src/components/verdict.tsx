import { CLASSIFICATION_LABELS, CLASSIFICATION_TONE } from "@/engine/config";
import { formatPercent } from "@/lib/format";
import type { Classification } from "@/types";

const TONE_STYLES: Record<
  string,
  { bg: string; text: string; border: string; dot: string; icon: string }
> = {
  great: { bg: "bg-sage-2", text: "text-sage", border: "border-sage/25", dot: "bg-sage", icon: "↘" },
  good: { bg: "bg-sage-2", text: "text-sage", border: "border-sage/25", dot: "bg-sage", icon: "✓" },
  fair: { bg: "bg-sea-2", text: "text-sea", border: "border-sea/25", dot: "bg-sea", icon: "=" },
  warn: { bg: "bg-clay-2", text: "text-clay", border: "border-clay/30", dot: "bg-clay", icon: "↗" },
  bad: { bg: "bg-terra-2", text: "text-terra", border: "border-terra/30", dot: "bg-terra", icon: "↑" },
};

export function verdictHeadline(classification: Classification): string {
  switch (classification) {
    case "below_market":
      return "Priced below the local market";
    case "good_deal":
      return "A good deal";
    case "fair_price":
      return "Fairly priced";
    case "slightly_expensive":
      return "A little on the expensive side";
    case "overpriced":
      return "Overpriced";
    case "significantly_overpriced":
      return "Significantly overpriced";
  }
}

export function verdictBody(classification: Classification, locality: string): string {
  switch (classification) {
    case "below_market":
      return `Comparable flats in ${locality} rent for meaningfully more. Double-check the condition, amenities and whether any charges are excluded before celebrating.`;
    case "good_deal":
      return `You'd be paying less than similar flats in ${locality} typically go for. It's a good position to negotiate from — or to move fast on.`;
    case "fair_price":
      return `This sits right inside the typical range for comparable flats in ${locality}. There's not much room to negotiate, but you're not being overcharged.`;
    case "slightly_expensive":
      return `You're paying a bit above comparable flats in ${locality}. Furnishing, floor or upkeep could justify some of it — worth asking.`;
    case "overpriced":
      return `Comparable flats in ${locality} rent for noticeably less. You have real negotiating room — or reason to keep looking.`;
    case "significantly_overpriced":
      return `This is well above what similar flats in ${locality} command. Unless there's something exceptional about it, expect pushback to be justified.`;
  }
}

export function VerdictCard({
  classification,
  differencePercent,
  localityName,
}: {
  classification: Classification;
  differencePercent: number;
  localityName: string;
}) {
  const tone = CLASSIFICATION_TONE[classification];
  const style = TONE_STYLES[tone];

  return (
    <div className={`rounded-2xl border ${style.border} ${style.bg} p-5 sm:p-6`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-wider ${style.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
            {CLASSIFICATION_LABELS[classification]}
          </span>
          <h1 className="h2 mt-2.5 text-ink">{verdictHeadline(classification)}</h1>
          <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink-2">
            {verdictBody(classification, localityName)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <span className={`block text-3xl font-bold tabular-nums tracking-tight sm:text-4xl ${style.text}`}>
            {formatPercent(differencePercent)}
          </span>
          <span className="mt-0.5 block text-[0.7rem] font-semibold uppercase tracking-wider text-mut">
            vs fair rent
          </span>
        </div>
      </div>
    </div>
  );
}
