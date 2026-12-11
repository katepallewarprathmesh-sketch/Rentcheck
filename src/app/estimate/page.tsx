import type { Metadata } from "next";
import Link from "next/link";
import { getLocalities } from "@/data/access";
import { EstimateForm } from "@/components/estimate-form";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "Rent calculator — check if an asking rent is fair",
  description:
    "Enter a Pune flat's locality, size, furnishing and asking rent. Get a fair-rent estimate, range, confidence score and comparables in under a minute.",
};

interface Props {
  searchParams: Promise<{ locality?: string; bhk?: string }>;
}

export default async function EstimatePage({ searchParams }: Props) {
  const { locality, bhk } = await searchParams;
  const localities = getLocalities();
  const initialBhk = bhk ? Number(bhk) : undefined;

  return (
    <>
      <Analytics />
      <div className="wrap max-w-3xl py-8 sm:py-12">
        <div className="mb-6">
          <p className="eyebrow">Rent estimator</p>
          <h1 className="h2 mt-1.5">Check your property&apos;s rent</h1>
          <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-relaxed text-ink-2">
            Three quick steps. We match your flat against comparable rental
            observations in the same locality and show whether the asking rent
            is fair.
          </p>
        </div>

        <EstimateForm
          localities={localities.map((l) => ({ id: l.id, name: l.name, slug: l.slug }))}
          initialLocalitySlug={locality}
          initialBhk={initialBhk}
        />

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["No signup", "Nothing to create. Nothing to log in to."],
            ["~60 seconds", "Three steps, then an answer."],
            ["Transparent", "Every comparable is shown with its date."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl border border-line bg-paper-2/50 px-4 py-3">
              <p className="text-[0.8125rem] font-semibold text-ink">{t}</p>
              <p className="mt-0.5 text-[0.75rem] text-mut">{d}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-[0.72rem] leading-relaxed text-mut">
          RentCheck estimates fair market rent from comparable observations. It
          is not a valuation or a guarantee. Read{" "}
          <Link href="/how-it-works" className="link-u">how the estimator works</Link>.
        </p>
      </div>
    </>
  );
}
