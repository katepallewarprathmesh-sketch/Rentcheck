export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      role="presentation"
    >
      <rect x="0.5" y="0.5" width="31" height="31" rx="9" fill="#0E3B2E" />
      <path
        d="M8.2 15.4 16 8.6l7.8 6.8"
        stroke="#C8F169"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.4 14.6v8.2h11.2v-8.2"
        stroke="#FFFDF6"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m13.3 19.2 2 2 3.7-4"
        stroke="#C8F169"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Logo size={size} />
      <span className="text-[1.15rem] font-bold tracking-[-0.03em] text-ink">
        rentcheck<span className="text-pine-3">.</span>
      </span>
    </span>
  );
}
