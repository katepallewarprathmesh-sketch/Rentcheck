"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { track } from "@/components/analytics";
import { AREA_BOUNDS, type FieldError } from "@/lib/validation";
import { formatINR } from "@/lib/format";
import type { Furnishing } from "@/types";

interface LocalityOption {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  localities: LocalityOption[];
  initialLocalitySlug?: string;
  initialBhk?: number;
  compact?: boolean;
}

type Step = 0 | 1 | 2;

const STEPS = [
  { title: "Property", hint: "Where and what size" },
  { title: "Details", hint: "Furnishing and amenities" },
  { title: "Rent", hint: "What's being asked" },
];

const FURNISH_OPTIONS: { value: Furnishing; label: string; sub: string }[] = [
  { value: "unfurnished", label: "Unfurnished", sub: "Bare walls" },
  { value: "semi-furnished", label: "Semi-furnished", sub: "Wardrobes, kitchen" },
  { value: "fully-furnished", label: "Fully furnished", sub: "Move-in ready" },
];

export function EstimateForm({
  localities,
  initialLocalitySlug,
  initialBhk,
  compact = false,
}: Props) {
  const router = useRouter();

  const [step, setStep] = useState<Step>(0);
  const [localityId, setLocalityId] = useState(
    () => localities.find((l) => l.slug === initialLocalitySlug)?.id ?? localities[0]?.id ?? "",
  );
  const [bhk, setBhk] = useState<number>(initialBhk && initialBhk >= 1 && initialBhk <= 4 ? initialBhk : 2);
  const [carpetArea, setCarpetArea] = useState("");
  const [furnishing, setFurnishing] = useState<Furnishing>("semi-furnished");
  const [bathrooms, setBathrooms] = useState(1);
  const [parking, setParking] = useState(true);
  const [askingRent, setAskingRent] = useState("");

  const [errors, setErrors] = useState<FieldError[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  const bounds = AREA_BOUNDS[bhk] ?? AREA_BOUNDS[2];
  const areaNum = Number(carpetArea);
  const areaHint =
    carpetArea === ""
      ? `Typical ${bhk} BHK: ${bounds.min}–${bounds.max} sqft`
      : areaNum >= bounds.min && areaNum <= bounds.max
        ? `Looks right for a ${bhk} BHK`
        : `Unusual for ${bhk} BHK (typical ${bounds.min}–${bounds.max} sqft)`;
  const areaValid = carpetArea !== "" && areaNum >= bounds.min && areaNum <= bounds.max;

  const errorFor = (field: string) => errors.find((e) => e.field === field)?.message;

  const rentNum = Number(askingRent);
  const rentValid = askingRent !== "" && rentNum >= 2000;
  const perSqft = rentValid && areaValid ? Math.round(rentNum / areaNum) : null;

  const begin = () => {
    if (!started) {
      setStarted(true);
      track("estimator_started", { locality_id: localityId });
    }
  };

  function validateStep(current: Step): boolean {
    const next: FieldError[] = [];
    if (current === 0) {
      if (!localityId) next.push({ field: "localityId", message: "Choose a locality." });
      if (carpetArea === "") {
        next.push({ field: "carpetAreaSqft", message: "Enter the carpet area in square feet." });
      } else if (!Number.isFinite(areaNum) || areaNum <= 0) {
        next.push({ field: "carpetAreaSqft", message: "Please enter a valid carpet area." });
      } else if (areaNum < bounds.min || areaNum > bounds.max) {
        next.push({
          field: "carpetAreaSqft",
          message: `Please enter a valid carpet area — ${bhk} BHK homes are typically ${bounds.min}–${bounds.max} sqft.`,
        });
      }
    }
    if (current === 2) {
      if (askingRent === "") {
        next.push({ field: "askingRent", message: "Enter the asking rent to compare this property." });
      } else if (!Number.isFinite(rentNum) || rentNum < 2000) {
        next.push({ field: "askingRent", message: "Enter a monthly rent of at least ₹2,000." });
      } else if (rentNum > 1_000_000) {
        next.push({ field: "askingRent", message: "That rent looks too high — please double-check." });
      }
    }
    setErrors(next);
    return next.length === 0;
  }

  const goNext = () => {
    begin();
    if (!validateStep(step)) return;
    if (step < 2) {
      setStep((s) => (s + 1) as Step);
    } else {
      void submit();
    }
  };

  async function submit() {
    if (!validateStep(2)) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localityId,
          bhk,
          carpetAreaSqft: areaNum,
          furnishing,
          bathrooms,
          parking,
          askingRent: rentNum,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (Array.isArray(data.fields)) {
          setErrors(data.fields as FieldError[]);
          setStep(0);
        } else {
          setServerError(data.error ?? "Something went wrong.");
        }
        setSubmitting(false);
        return;
      }

      track("estimator_completed", { locality_id: localityId, bhk });
      if (data.ok) {
        track("rent_estimate_generated", {
          classification: data.classification,
          confidence: data.confidence,
          comparable_count: data.comparableCount,
        });
      }

      if (data.reportId) {
        router.push(`/report/${data.reportId}`);
      } else {
        // Insufficient data: no report to persist.
        router.push(
          `/estimate/insufficient?locality=${encodeURIComponent(localityId)}&bhk=${bhk}`,
        );
      }
    } catch {
      setServerError("Couldn't calculate your estimate. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  const selectedLocality = useMemo(
    () => localities.find((l) => l.id === localityId),
    [localities, localityId],
  );

  return (
    <div className={compact ? "" : "card p-5 sm:p-7"}>
      {/* Stepper */}
      <div className="mb-6">
        <ol className="flex items-center gap-2" aria-label="Estimator progress">
          {STEPS.map((s, i) => {
            const state = i < step ? "done" : i === step ? "current" : "todo";
            return (
              <li key={s.title} className="flex flex-1 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    begin();
                    if (i < step) setStep(i as Step);
                  }}
                  disabled={i > step}
                  className="flex items-center gap-2 rounded-lg px-1 py-1 text-left disabled:cursor-default"
                  aria-current={state === "current" ? "step" : undefined}
                >
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.75rem] font-bold transition-colors ${
                      state === "current"
                        ? "bg-pine text-white"
                        : state === "done"
                          ? "bg-lime text-pine"
                          : "bg-paper-2 text-mut"
                    }`}
                  >
                    {state === "done" ? <CheckIcon /> : i + 1}
                  </span>
                  <span className="hidden flex-col sm:flex">
                    <span
                      className={`text-[0.8125rem] font-semibold leading-tight ${
                        state === "todo" ? "text-mut" : "text-ink"
                      }`}
                    >
                      {s.title}
                    </span>
                    <span className="text-[0.6875rem] leading-tight text-mut">{s.hint}</span>
                  </span>
                </button>
                {i < STEPS.length - 1 && (
                  <span
                    className={`h-px flex-1 rounded ${i < step ? "bg-pine-3" : "bg-line-2"}`}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          goNext();
        }}
      >
        {step === 0 && (
          <div className="space-y-5">
            <Field label="Locality" htmlFor="locality" error={errorFor("localityId")}>
              <div className="relative">
                <select
                  id="locality"
                  className="field-input appearance-none pr-10"
                  value={localityId}
                  onChange={(e) => {
                    setLocalityId(e.target.value);
                    track("locality_selected", { locality_id: e.target.value });
                  }}
                  aria-invalid={Boolean(errorFor("localityId"))}
                >
                  {localities.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}, Pune
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </div>
            </Field>

            <fieldset>
              <legend className="field-label">Configuration</legend>
              <div className="seg grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <label key={n} className="seg-opt" data-checked={bhk === n}>
                    <input
                      type="radio"
                      name="bhk"
                      value={n}
                      checked={bhk === n}
                      onChange={() => {
                        setBhk(n);
                        setBathrooms(Math.min(n, 6));
                      }}
                    />
                    <span className="text-base font-bold">{n}</span>
                    <span className="text-[0.65rem] font-medium opacity-80">BHK</span>
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-mut">1 RK or studio? Choose 1 BHK.</p>
            </fieldset>

            <Field
              label="Carpet area (sqft)"
              htmlFor="area"
              error={errorFor("carpetAreaSqft")}
              hint={
                <span className={areaValid ? "text-sage" : "text-mut"}>
                  {areaHint}
                  {perSqft ? ` · ≈ ₹${perSqft}/sqft` : ""}
                </span>
              }
            >
              <div className="relative">
                <input
                  id="area"
                  type="number"
                  inputMode="numeric"
                  min={bounds.min}
                  max={bounds.max}
                  step={10}
                  placeholder={String(Math.round((bounds.min + bounds.max) / 2))}
                  className="field-input pr-16"
                  value={carpetArea}
                  onChange={(e) => setCarpetArea(e.target.value)}
                  aria-invalid={Boolean(errorFor("carpetAreaSqft"))}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-mut">
                  sqft
                </span>
              </div>
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <fieldset>
              <legend className="field-label">Furnishing</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {FURNISH_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="seg-opt !items-start !min-h-[70px] !justify-center px-3 text-left"
                    data-checked={furnishing === opt.value}
                  >
                    <input
                      type="radio"
                      name="furnishing"
                      value={opt.value}
                      checked={furnishing === opt.value}
                      onChange={() => setFurnishing(opt.value)}
                    />
                    <span className="text-sm font-semibold">{opt.label}</span>
                    <span className="text-[0.7rem] font-medium opacity-75">{opt.sub}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Bathrooms" htmlFor="bathrooms">
                <div className="seg grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <label key={n} className="seg-opt !min-h-[48px]" data-checked={bathrooms === n}>
                      <input
                        type="radio"
                        name="bathrooms"
                        checked={bathrooms === n}
                        onChange={() => setBathrooms(n)}
                      />
                      <span className="font-bold">{n}{n === 3 ? "+" : ""}</span>
                    </label>
                  ))}
                </div>
              </Field>

              <fieldset>
                <legend className="field-label">Parking</legend>
                <div className="seg grid-cols-2">
                  <label className="seg-opt !min-h-[48px]" data-checked={parking}>
                    <input type="radio" name="parking" checked={parking} onChange={() => setParking(true)} />
                    <span className="font-semibold">Yes</span>
                  </label>
                  <label className="seg-opt !min-h-[48px]" data-checked={!parking}>
                    <input type="radio" name="parking" checked={!parking} onChange={() => setParking(false)} />
                    <span className="font-semibold">No</span>
                  </label>
                </div>
              </fieldset>
            </div>

            <div className="rounded-xl border border-line bg-paper-2/60 px-4 py-3 text-[0.8125rem] leading-relaxed text-ink-2">
              <strong className="font-semibold text-ink">
                {selectedLocality?.name ?? "This locality"} · {bhk} BHK · {areaNum || "—"} sqft
              </strong>
              <br />
              {furnishing === "fully-furnished"
                ? "Fully furnished homes typically rent 10–14% above semi-furnished."
                : furnishing === "unfurnished"
                  ? "Unfurnished homes typically rent 10–12% below semi-furnished."
                  : "Semi-furnished is the most common configuration in Pune."}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <Field
              label="Monthly asking rent"
              htmlFor="rent"
              error={errorFor("askingRent")}
              hint={
                rentValid && areaValid ? (
                  <span className="text-mut">
                    ≈ ₹{Math.round(rentNum / areaNum)}/sqft/month · {formatINR(rentNum)} per month
                  </span>
                ) : (
                  <span className="text-mut">The rent the landlord or broker is asking.</span>
                )
              }
            >
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base font-semibold text-ink-2">
                  ₹
                </span>
                <input
                  id="rent"
                  type="number"
                  inputMode="numeric"
                  min={2000}
                  step={500}
                  placeholder="28,000"
                  className="field-input pl-9 text-lg font-semibold"
                  value={askingRent}
                  onChange={(e) => setAskingRent(e.target.value)}
                  aria-invalid={Boolean(errorFor("askingRent"))}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-mut">
                  /month
                </span>
              </div>
            </Field>

            <div className="rounded-xl border border-line bg-paper-2/60 p-4">
              <p className="text-[0.8125rem] font-semibold text-ink">Your property</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                <Summary k="Locality" v={`${selectedLocality?.name ?? "—"}, Pune`} />
                <Summary k="Configuration" v={`${bhk} BHK`} />
                <Summary k="Carpet area" v={`${areaNum || "—"} sqft`} />
                <Summary
                  k="Furnishing"
                  v={furnishing === "fully-furnished" ? "Fully furnished" : furnishing === "semi-furnished" ? "Semi-furnished" : "Unfurnished"}
                />
                <Summary k="Bathrooms" v={String(bathrooms)} />
                <Summary k="Parking" v={parking ? "Yes" : "No"} />
              </dl>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-lime/60 bg-lime-2/50 px-4 py-3">
              <span className="mt-0.5 text-pine" aria-hidden="true">
                <InfoIcon />
              </span>
              <p className="text-[0.8125rem] leading-relaxed text-pine">
                We&apos;ll compare this rent with similar flats in{" "}
                <strong className="font-semibold">{selectedLocality?.name}</strong> and show you
                the fair range, a confidence score and the comparable observations behind it.
              </p>
            </div>

            {serverError && (
              <p role="alert" className="rounded-xl border border-terra/30 bg-terra-2 px-4 py-3 text-sm text-terra">
                {serverError}
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setErrors([]);
                setStep((s) => (s - 1) as Step);
              }}
            >
              <ArrowLeft /> Back
            </button>
          ) : (
            <Link href="/rent/pune" className="btn btn-ghost">
              Browse localities
            </Link>
          )}

          <button type="submit" className="btn btn-primary flex-1 sm:flex-none sm:min-w-[220px]" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner /> Checking rents…
              </>
            ) : step < 2 ? (
              <>
                Continue <ArrowRight />
              </>
            ) : (
              <>Calculate fair rent</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">
        {label}
      </label>
      {children}
      {error ? (
        <p className="field-error" role="alert">
          <WarnIcon /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs">{hint}</p>
      ) : null}
    </div>
  );
}

function Summary({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[0.7rem] leading-tight text-mut">{k}</dt>
      <dd className="truncate text-[0.8125rem] font-semibold leading-snug text-ink">{v}</dd>
    </div>
  );
}

/* ---- inline icons ---- */
function ChevronDown() {
  return (
    <svg className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 6 4 4 4-4" stroke="#3D4A44" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="m2.5 7.5 3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ArrowRight() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10m0 0L9 4m4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ArrowLeft() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13 8H3m0 0 4-4M3 8l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function WarnIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 5v3.5M8 11h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function InfoIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7.5V11M8 5h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function Spinner() {
  return (
    <svg className="animate-spin" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
