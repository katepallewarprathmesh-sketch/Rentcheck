import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap flex max-w-xl flex-col items-center py-20 text-center">
      <p className="serif-it text-[5rem] leading-none text-pine-3">404</p>
      <h1 className="h2 mt-3">We can&apos;t find that page</h1>
      <p className="mt-3 max-w-[40ch] text-[0.9375rem] leading-relaxed text-ink-2">
        The locality may not exist yet, the link may be stale, or a report may
        have expired. Either way, the rent still needs checking.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">Go home</Link>
        <Link href="/rent/pune" className="btn btn-ghost">Browse Pune localities</Link>
      </div>
    </div>
  );
}
