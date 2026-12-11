import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@/components/analytics";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What RentCheck collects, why, how long we keep it, and how to have your data deleted. Minimal data, no third parties.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <Analytics />
      <article className="wrap max-w-3xl py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[0.8125rem] text-mut">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-2">Privacy</span>
        </nav>

        <p className="eyebrow">Privacy</p>
        <h1 className="h2 mt-1.5">Short policy, actually followed</h1>
        <p className="mt-3 text-[1rem] leading-relaxed text-ink-2">
          RentCheck is built to need as little of your data as possible. No
          accounts, no phone numbers, no location tracking, no third-party
          advertising. Here&apos;s exactly what we do collect and why.
        </p>

        <div className="prose-rc mt-10 space-y-9">
          <section>
            <h2 className="h3">What we collect</h2>
            <div className="mt-3 overflow-hidden rounded-xl border border-line">
              <table className="table-clean w-full">
                <thead>
                  <tr><th>Data</th><th>When</th><th>Why</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-medium text-ink">Rent estimate inputs</td>
                    <td>When you use the calculator</td>
                    <td>To compute and (if you share it) save a report. Not linked to you.</td>
                  </tr>
                  <tr>
                    <td className="font-medium text-ink">Contributed observations</td>
                    <td>When you submit the contribute form</td>
                    <td>To improve locality estimates. No name, email, phone or address is collected.</td>
                  </tr>
                  <tr>
                    <td className="font-medium text-ink">Email address</td>
                    <td>Only if you join the waitlist</td>
                    <td>To send the updates you asked for. Never sold, never shared.</td>
                  </tr>
                  <tr>
                    <td className="font-medium text-ink">Feedback votes</td>
                    <td>When you rate a report</td>
                    <td>To catch inaccurate estimates. No identity attached.</td>
                  </tr>
                  <tr>
                    <td className="font-medium text-ink">Basic usage events</td>
                    <td>As you browse</td>
                    <td>Page views and feature events, aggregated, no cross-site tracking, no cookies for advertising.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="h3">What we deliberately don&apos;t collect</h2>
            <ul className="mt-2 space-y-1.5 text-[0.9375rem]">
              <li>· Exact residential addresses, unit numbers or landlord identities</li>
              <li>· Phone numbers or government IDs</li>
              <li>· Precise geolocation</li>
              <li>· Payment details (there is nothing to pay for)</li>
              <li>· Data sold or shared with brokers or advertisers</li>
            </ul>
          </section>

          <section>
            <h2 className="h3">Retention</h2>
            <p className="mt-2 text-[0.9375rem]">
              Waitlist emails are kept until you unsubscribe or request deletion.
              Rental observations are kept indefinitely as part of the market
              dataset, but they contain no personal information. Usage events are
              kept for up to 24 months for product decisions.
            </p>
          </section>

          <section>
            <h2 className="h3">Your rights</h2>
            <p className="mt-2 text-[0.9375rem]">
              You can ask us to access, correct or delete any data associated with
              you at any time. Because we store almost nothing that can identify
              you, this is usually a one-email conversation. Write to{" "}
              <a href="mailto:privacy@rentcheck.in" className="link-u">privacy@rentcheck.in</a>{" "}
              and we&apos;ll respond within 7 days.
            </p>
          </section>

          <section>
            <h2 className="h3">Hosting and sub-processors</h2>
            <p className="mt-2 text-[0.9375rem]">
              The site is hosted on Vercel and data is stored on Supabase
              (Postgres), both with standard security controls. No analytics SDKs
              are embedded in the page. Email, if you join the waitlist, is
              handled by our transactional email provider solely to deliver the
              messages you opted into.
            </p>
          </section>

          <section>
            <h2 className="h3">Contact</h2>
            <p className="mt-2 text-[0.9375rem]">
              Questions, corrections, or a takedown request:{" "}
              <a href="mailto:privacy@rentcheck.in" className="link-u">privacy@rentcheck.in</a>.
            </p>
          </section>

          <p className="text-[0.8125rem] text-mut">Last updated: 11 December 2026.</p>
        </div>
      </article>
    </>
  );
}
