import Link from "next/link";
import { Wordmark } from "@/components/logo";

const NAV = [
  { href: "/rent/pune", label: "Localities" },
  { href: "/estimate", label: "Calculator" },
  { href: "/contribute", label: "Contribute rent" },
  { href: "/how-it-works", label: "How it works" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="RentCheck home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-[0.875rem] font-medium text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/waitlist" className="btn btn-ghost btn-sm hidden sm:inline-flex">
            Rent alerts
          </Link>
          <Link href="/estimate" className="btn btn-primary btn-sm">
            Check my rent
            <ArrowRight />
          </Link>
        </div>
      </div>

      {/* Mobile secondary nav */}
      <nav
        aria-label="Secondary"
        className="flex items-center gap-1 overflow-x-auto border-t border-line px-4 py-1.5 md:hidden"
        style={{ scrollbarWidth: "none" }}
      >
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-medium text-mut hover:text-ink"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function ArrowRight() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8h10m0 0L9 4m4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
