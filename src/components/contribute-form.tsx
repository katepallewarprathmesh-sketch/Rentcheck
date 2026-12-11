"use client";

import { useState } from "react";
import Link from "next/link";
import { track } from "@/components/analytics";
import { AREA_BOUNDS, type FieldError } from "@/lib/validation";
import type { Furnishing } from "@/types";

interface Props {
  localities: { id: string; name: string }[];
  initialLocalityId?: string;
}

const FURNISH: { value: Furnishing; label: string }[] = [
  { value: "unfurnished", label: "Unfurnished" },
  { value: "semi-furnished", label: "Semi-furnished" },
  { value: "fully-furnished", label: "Fully furnished" },
];

export function ContributeForm({ localities, initialLocalityId }: Props) {
  const today = new Date().toISOString().slice(0, 10);

  const [localityId, setLocalityId] = useState(initialLocalityId ?? localities[0]?.id ?? "");
  const [bhk, setBhk] = useState(2);
  const [area, setArea] = useState("");
  const [furnishing, setFurnishing] = useState<Furnishing>("semi-furnished");
  const [bathrooms, setBathrooms] = useState(2);
  const [parking, setParking] = useState(true);
  const [rent, setRent] = useState("");
  const [observedOn, setObservedOn] = useState(today);
  const [building, setBuilding] = useState("");
  const [sourceNote, setSourceNote] = useState("");
  const [consent, setConsent] = useState(false);

  const [errors, setErrors] = useState<FieldError[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"new" | "duplicate" | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const errorFor = (f: string) => errors.find((e) => e.field === f)?.message;
  const bounds = AREA_BOUNDS[bhk] ?? AREA_BOUNDS[2];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: FieldError[] = [];
    const areaNum = Number(area);
    const rentNum = Number(rent);

    if (!localityId) errs.push({ field: "localityId", message: "Choose a locality." });
    if (!area || areaNum < bounds.min || areaNum > bounds.max)
      errs.push({
        field: "carpetAreaSqft",
        message: `Please enter a valid carpet area — ${bhk} BHK homes are typically ${bounds.min}–${bounds.max} sqft.`,
      });
    if (!rent || rentNum < 2000)
      errs.push({ field: "monthlyRent", message: "Enter a monthly rent of at least ₹2,000." });
    if (!consent)
      errs.push({
        field: "consent",
        message: "Please confirm you are allowed to share this information.",
      });

    if (errs.length) {
      setErrors(errs);
      return;
    }

    setErrors([]);
    setBusy(true);
    setServerError(null);

    try {
      const res = await fetch("/api/observations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localityId,
          bhk,
          carpetAreaSqft: areaNum,
          furnishing,
          bathrooms,
          parking,
          monthlyRent: rentNum,
          observedOn,
          building: building.trim() || undefined,
          sourceNote: sourceNote.trim() || undefined,
          consent,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (Array.isArray(data.fields)) {
          setErrors(data.fields as FieldError[]);
        } else {
          setServerError(data.error ?? "Couldn't submit. Please try again.");
        }
        setBusy(false);
        return;
      }

      track("property_submitted", { locality_id: localityId });
      setDone(data.duplicate ? "duplicate" : "new");
    } catch {
      setServerError("Couldn't submit. Check your connection and try again.");
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sage-2 text-sage">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 className="h3 mt-4">
          {done === "duplicate" ? "We already have this one" : "Thanks — submitted for review"}
        </h2>
        <p className="mx-auto mt-2 max-w-[44ch] text-[0.9rem] leading-relaxed text-ink-2">
          {done === "duplicate"
            ? "A matching observation already exists, so we've kept one clean record instead of duplicating it."
            : "Your rental observation has been added to our moderation queue. Verified observations feed directly into locality estimates."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/rent/pune" className="btn btn-primary">Browse localities</Link>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setDone(null);
              setRent("");
              setArea("");
              setBuilding("");
              setSourceNote("");
              setConsent(false);
              setBusy(false);
            }}
          >
            Submit another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="card p-5 sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="c-loc" className="field-label">Locality</label>
          <select
            id="c-loc"
            className="field-input"
            value={localityId}
            onChange={(e) => setLocalityId(e.target.value)}
            aria-invalid={Boolean(errorFor("localityId"))}
          >
            {localities.map((l) => (
              <option key={l.id} value={l.id}>{l.name}, Pune</option>
            ))}
          </select>
          {errorFor("localityId") && <p className="field-error" role="alert">{errorFor("localityId")}</p>}
        </div>

        <fieldset className="sm:col-span-2">
          <legend className="field-label">Configuration</legend>
          <div className="seg grid-cols-4 !gap-2 sm:max-w-sm">
            {[1, 2, 3, 4].map((n) => (
              <label key={n} className="seg-opt" data-checked={bhk === n}>
                <input type="radio" name="c-bhk" checked={bhk === n} onChange={() => { setBhk(n); setBathrooms(Math.min(n, 3)); }} />
                <span className="font-bold">{n}</span>
                <span className="text-[0.62rem] opacity-80">BHK</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="c-area" className="field-label">Carpet area (sqft)</label>
          <input
            id="c-area"
            type="number"
            inputMode="numeric"
            className="field-input"
            placeholder={`e.g. ${Math.round((bounds.min + bounds.max) / 2)}`}
            value={area}
            onChange={(e) => setArea(e.target.value)}
            aria-invalid={Boolean(errorFor("carpetAreaSqft"))}
          />
          {errorFor("carpetAreaSqft") ? (
            <p className="field-error" role="alert">{errorFor("carpetAreaSqft")}</p>
          ) : (
            <p className="mt-1.5 text-xs text-mut">{bounds.min}–{bounds.max} sqft is typical for {bhk} BHK</p>
          )}
        </div>

        <div>
          <label htmlFor="c-rent" className="field-label">Monthly rent (₹)</label>
          <input
            id="c-rent"
            type="number"
            inputMode="numeric"
            className="field-input"
            placeholder="e.g. 25000"
            value={rent}
            onChange={(e) => setRent(e.target.value)}
            aria-invalid={Boolean(errorFor("monthlyRent"))}
          />
          {errorFor("monthlyRent") && <p className="field-error" role="alert">{errorFor("monthlyRent")}</p>}
        </div>

        <fieldset className="sm:col-span-2">
          <legend className="field-label">Furnishing</legend>
          <div className="seg grid-cols-3 !gap-2">
            {FURNISH.map((f) => (
              <label key={f.value} className="seg-opt !min-h-[46px]" data-checked={furnishing === f.value}>
                <input type="radio" name="c-furn" checked={furnishing === f.value} onChange={() => setFurnishing(f.value)} />
                <span className="text-[0.8125rem] font-semibold">{f.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="c-bath" className="field-label">Bathrooms</label>
          <select id="c-bath" className="field-input" value={bathrooms} onChange={(e) => setBathrooms(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="field-label">Parking included?</legend>
          <div className="seg grid-cols-2 !gap-2">
            <label className="seg-opt !min-h-[48px]" data-checked={parking}>
              <input type="radio" name="c-park" checked={parking} onChange={() => setParking(true)} />
              <span className="font-semibold">Yes</span>
            </label>
            <label className="seg-opt !min-h-[48px]" data-checked={!parking}>
              <input type="radio" name="c-park" checked={!parking} onChange={() => setParking(false)} />
              <span className="font-semibold">No</span>
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="c-date" className="field-label">When did you observe this rent?</label>
          <input
            id="c-date"
            type="date"
            max={today}
            min="2022-01-01"
            className="field-input"
            value={observedOn}
            onChange={(e) => setObservedOn(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="c-building" className="field-label">Building / society <span className="font-normal text-mut">(optional)</span></label>
          <input
            id="c-building"
            type="text"
            maxLength={120}
            className="field-input"
            placeholder="e.g. Megapolis, Phase 2"
            value={building}
            onChange={(e) => setBuilding(e.target.value)}
          />
          <p className="mt-1.5 text-xs text-mut">Never shown publicly. Helps us spot duplicates.</p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="c-note" className="field-label">How do you know this rent? <span className="font-normal text-mut">(optional)</span></label>
          <input
            id="c-note"
            type="text"
            maxLength={300}
            className="field-input"
            placeholder="e.g. I signed this lease; my friend's flat; saw it in a WhatsApp group"
            value={sourceNote}
            onChange={(e) => setSourceNote(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-line bg-paper-2/60 p-4">
        <label className="flex items-start gap-2.5 text-[0.8125rem] leading-relaxed text-ink-2">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-pine"
            aria-invalid={Boolean(errorFor("consent"))}
          />
          <span>
            I confirm I&apos;m allowed to share this information, it&apos;s as
            accurate as I can make it, and I understand it will be reviewed and
            may appear anonymously in RentCheck estimates.
          </span>
        </label>
        {errorFor("consent") && <p className="field-error" role="alert">{errorFor("consent")}</p>}
      </div>

      {serverError && (
        <p role="alert" className="mt-4 rounded-xl border border-terra/30 bg-terra-2 px-4 py-3 text-sm text-terra">
          {serverError}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="hidden text-[0.72rem] leading-snug text-mut sm:block">
          No accounts, no email required. Your submission can&apos;t identify you.
        </p>
        <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={busy}>
          {busy ? "Submitting…" : "Submit rental observation"}
        </button>
      </div>
    </form>
  );
}
