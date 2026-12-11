import type { Metadata } from "next";
import { getLocalities } from "@/data/access";
import { ContributeForm } from "@/components/contribute-form";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "Contribute a rental observation",
  description:
    "Know what a Pune flat actually rents for? Share it anonymously and sharpen every renter's fair-rent estimate.",
};

interface Props {
  searchParams: Promise<{ locality?: string }>;
}

export default async function ContributePage({ searchParams }: Props) {
  const { locality } = await searchParams;
  const localities = getLocalities();
  const initial = localities.find((l) => l.slug === locality)?.id;

  return (
    <>
      <Analytics />
      <div className="wrap max-w-3xl py-8 sm:py-12">
        <div className="mb-6">
          <p className="eyebrow">Contribute</p>
          <h1 className="h2 mt-1.5">Know a rent we don&apos;t?</h1>
          <p className="mt-2 max-w-[56ch] text-[0.9375rem] leading-relaxed text-ink-2">
            Signed a lease? Paying rent, or know a neighbour who is? Every real
            observation makes the next estimate sharper. It&apos;s anonymous, it
            takes a minute, and every submission goes through review first.
          </p>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          {[
            ["Anonymous", "No name, email or phone collected"],
            ["Reviewed", "Checked against duplicates before use"],
            ["Valuable", "Directly improves locality estimates"],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl border border-line bg-paper-2/50 px-4 py-3">
              <p className="text-[0.8125rem] font-semibold text-ink">{t}</p>
              <p className="mt-0.5 text-[0.75rem] text-mut">{d}</p>
            </div>
          ))}
        </div>

        <ContributeForm
          localities={localities.map((l) => ({ id: l.id, name: l.name }))}
          initialLocalityId={initial}
        />
      </div>
    </>
  );
}
