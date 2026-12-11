import type { Metadata } from "next";
import Link from "next/link";
import { getLocalities, getLocalityById } from "@/data/access";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "Not enough data yet",
  robots: { index: false, follow: false },
};

interface Props {
  searchParams: Promise<{ locality?: string; bhk?: string }>;
}

export default async function InsufficientPage({ searchParams }: Props) {
  const { locality } = await searchParams;
  const loc = locality ? getLocalityById(locality) : null;
  const localities = getLocalities();

  return (
    <>
      <Analytics />
      <div className="wrap max-w-2xl py-14 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-clay-2 text-clay">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 19h16M6 19V9m4 10V5m4 14v-7m4 7v-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
        <h1 className="h2 mt-5">We need more data to estimate this</h1>
        <p className="mx-auto mt-3 max-w-[46ch] text-[0.9375rem] leading-relaxed text-ink-2">
          {loc ? loc.name : "This locality"} doesn&apos;t have enough comparable
          rental observations for this configuration yet. Rather than invent a
          number, we&apos;d rather tell you honestly.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/contribute" className="btn btn-primary">
            Share a rent you know
          </Link>
          <Link href="/estimate" className="btn btn-ghost">
            Try another configuration
          </Link>
        </div>

        <div className="mx-auto mt-10 max-w-md text-left">
          <p className="eyebrow mb-3 text-center">Try a locality with more data</p>
          <ul className="flex flex-wrap justify-center gap-2">
            {localities.slice(0, 6).map((l) => (
              <li key={l.id}>
                <Link
                  href={`/rent/pune/${l.slug}`}
                  className="chip transition-colors hover:border-pine-3 hover:text-pine-3"
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
