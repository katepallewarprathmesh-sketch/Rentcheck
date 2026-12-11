import type { Metadata } from "next";
import { getLocalities } from "@/data/access";
import { WaitlistForm } from "@/components/waitlist-form";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "Rent alerts — get notified when your locality is covered",
  description:
    "Join the RentCheck waitlist for early access when we add your locality or launch rent alerts.",
};

export default function WaitlistPage() {
  const localities = getLocalities();

  return (
    <>
      <Analytics />
      <div className="wrap max-w-xl py-12 sm:py-16">
        <div className="text-center">
          <span className="mascot-badge mx-auto">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-lime text-pine">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M6 1.5 7.4 4.4l3.1.4-2.3 2.2.6 3.1L6 8.6l-2.8 1.5.6-3.1L1.5 4.8l3.1-.4L6 1.5Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
              </svg>
            </span>
            Early access
          </span>
          <h1 className="h2 mt-5">Be first in your locality</h1>
          <p className="mx-auto mt-3 max-w-[44ch] text-[0.9375rem] leading-relaxed text-ink-2">
            We&apos;re growing carefully: more Pune localities first, then new
            cities. Leave your email and we&apos;ll only write when there&apos;s
            something worth telling you.
          </p>
        </div>

        <div className="card mt-8 p-5 sm:p-7">
          <WaitlistForm localities={localities.map((l) => ({ id: l.id, name: l.name }))} />
        </div>

        <div className="mt-6 rounded-xl border border-line bg-paper-2/50 p-4">
          <p className="text-[0.75rem] leading-relaxed text-mut">
            <strong className="font-semibold text-ink-2">What you&apos;ll get:</strong>{" "}
            a note when your locality starts publishing estimates, and occasional
            renter-focused guides. No listings spam, no broker leads, no third-party
            sharing. Unsubscribe in one click.
          </p>
        </div>
      </div>
    </>
  );
}
