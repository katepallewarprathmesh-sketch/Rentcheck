import Link from "next/link";
import { Wordmark } from "@/components/logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/estimate", label: "Rent calculator" },
      { href: "/rent/pune", label: "Locality guides" },
      { href: "/contribute", label: "Contribute a rent" },
      { href: "/waitlist", label: "Rent alerts" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/how-it-works", label: "How estimates work" },
      { href: "/how-it-works#confidence", label: "Confidence scores" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
  {
    title: "Data",
    links: [
      { href: "/rent/pune/baner", label: "Baner rents" },
      { href: "/rent/pune/wakad", label: "Wakad rents" },
      { href: "/rent/pune/kharadi", label: "Kharadi rents" },
      { href: "/rent/pune/viman-nagar", label: "Viman Nagar rents" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-paper-2/60">
      <div className="wrap py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Wordmark size={26} />
            <p className="mt-3 max-w-[30ch] text-sm leading-relaxed text-mut">
              Rental price intelligence for Indian renters. Know whether the
              asking rent is fair before you sign.
            </p>
            <p className="mt-4 text-sm text-mut">
              Feedback or data correction?{" "}
              <a href="mailto:hello@rentcheck.in" className="link-u">
                hello@rentcheck.in
              </a>
            </p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="eyebrow mb-3">{col.title}</p>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-2 transition-colors hover:text-pine-3"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 border-t border-line pt-6">
          <p className="text-xs leading-relaxed text-mut">
            RentCheck estimates a fair <em>market</em> rent from comparable rental
            observations. It is not a valuation, not legal or financial advice,
            and not a guarantee of what any specific landlord will accept. Always
            verify a property in person before paying.
          </p>
          <p className="mt-3 text-xs text-mut">
            © {new Date().getFullYear()} RentCheck · Live in Pune, India · Estimates
            computed from dated rental observations, refreshed as data arrives.
          </p>
        </div>
      </div>
    </footer>
  );
}
