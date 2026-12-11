"use client";

import { useState } from "react";
import { track } from "@/components/analytics";

interface Props {
  localities: { id: string; name: string }[];
  compact?: boolean;
}

export function WaitlistForm({ localities, compact = false }: Props) {
  const [email, setEmail] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailValid) { setError("Enter a valid email address."); return; }
    if (!consent) { setError("Please tick the consent box to join the list."); return; }
    setError(null);
    setState("busy");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), localityId: localityId || null, consent: true }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const fieldError = Array.isArray(data.fields) ? data.fields[0]?.message : null;
        throw new Error(fieldError ?? "Couldn't save that.");
      }
      track("waitlist_signup", { locality_id: localityId || null });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save that. Try again.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-sage/25 bg-sage-2/60 p-4">
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sage text-white">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="m2 6.5 2.5 2.5L10 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div>
          <p className="font-semibold text-ink">You&apos;re on the list.</p>
          <p className="text-sm text-ink-2">We&apos;ll email when your locality goes live. No spam, ever.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div className={compact ? "space-y-2.5" : "grid gap-3 sm:grid-cols-2"}>
        <div>
          <label htmlFor={`wl-email-${compact ? "c" : "f"}`} className="sr-only">Email address</label>
          <input
            id={`wl-email-${compact ? "c" : "f"}`}
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="field-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(error && !emailValid)}
          />
        </div>
        <div>
          <label htmlFor={`wl-loc-${compact ? "c" : "f"}`} className="sr-only">Locality interest (optional)</label>
          <div className="relative">
            <select
              id={`wl-loc-${compact ? "c" : "f"}`}
              className="field-input appearance-none pr-9"
              value={localityId}
              onChange={(e) => setLocalityId(e.target.value)}
            >
              <option value="">Locality interest (optional)</option>
              {localities.map((l) => (
                <option key={l.id} value={l.id}>{l.name}, Pune</option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m4 6 4 4 4-4" stroke="#3D4A44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>

      <label className="flex items-start gap-2.5 text-[0.8125rem] leading-snug text-ink-2">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-pine"
          required
        />
        <span>
          I agree to receive occasional RentCheck emails about my locality. I can unsubscribe any time. See the{" "}
          <a href="/privacy" className="link-u">privacy policy</a>.
        </span>
      </label>

      {error && <p role="alert" className="text-sm font-medium text-terra">{error}</p>}

      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={state === "busy"}>
        {state === "busy" ? "Adding you…" : "Join the waitlist"}
      </button>
    </form>
  );
}
