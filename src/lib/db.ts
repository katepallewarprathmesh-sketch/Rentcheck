import { OBSERVATIONS } from "@/data/observations";
import type { EstimateInput, EstimateSuccess, Observation } from "@/types";

/**
 * Server-side data access.
 *
 * Reads/writes go to Supabase's REST API when SUPABASE_URL + SUPABASE_ANON_KEY
 * are configured (RLS policies in supabase/migrations enforce safety). When the
 * database is unreachable or unconfigured, reads fall back to the bundled seed
 * dataset and report storage falls back to an in-process map so the product
 * still works end-to-end in local preview.
 */

const SUPABASE_URL = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const dbConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

function headers(extra?: Record<string, string>): HeadersInit {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

interface DbObservation {
  id: string;
  locality_id: string;
  bhk: number;
  carpet_area_sqft: number;
  furnishing: string;
  bathrooms: number;
  parking: boolean;
  monthly_rent: number;
  observed_on: string;
  verification_status: string;
  source_type: string;
}

function mapObservation(row: DbObservation): Observation {
  return {
    id: row.id,
    localityId: row.locality_id,
    bhk: Number(row.bhk),
    carpetAreaSqft: Number(row.carpet_area_sqft),
    furnishing: row.furnishing as Observation["furnishing"],
    bathrooms: Number(row.bathrooms),
    parking: Boolean(row.parking),
    monthlyRent: Number(row.monthly_rent),
    observedOn: String(row.observed_on).slice(0, 10),
    verificationStatus: row.verification_status as Observation["verificationStatus"],
    sourceType: row.source_type as Observation["sourceType"],
  };
}

/** Fetch all non-rejected observations, DB-first with static fallback. */
export async function getObservations(): Promise<Observation[]> {
  if (!dbConfigured) return OBSERVATIONS;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/rental_observations?select=id,locality_id,bhk,carpet_area_sqft,furnishing,bathrooms,parking,monthly_rent,observed_on,verification_status,source_type&verification_status=neq.rejected&limit=5000`,
      { headers: headers(), next: { revalidate: 120 } },
    );
    if (!res.ok) return OBSERVATIONS;
    const rows = (await res.json()) as DbObservation[];
    if (!Array.isArray(rows) || rows.length === 0) return OBSERVATIONS;
    return rows.map(mapObservation);
  } catch {
    return OBSERVATIONS;
  }
}

export async function getObservationsForLocality(localityId: string): Promise<Observation[]> {
  const all = await getObservations();
  return all.filter((o) => o.localityId === localityId);
}

/* ------------------------------------------------------------------ */
/* Reports                                                              */
/* ------------------------------------------------------------------ */

interface StoredReport {
  id: string;
  input: unknown;
  result: unknown;
  created_at?: string;
}

const memoryReports = new Map<string, StoredReport>();

export async function saveReport(
  input: EstimateInput,
  result: EstimateSuccess,
): Promise<string | null> {
  if (dbConfigured) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/reports`, {
        method: "POST",
        headers: headers({ Prefer: "return=representation" }),
        body: JSON.stringify({ locality_id: input.localityId, input, result }),
        cache: "no-store",
      });
      if (res.ok) {
        const rows = (await res.json()) as StoredReport[];
        if (rows[0]?.id) return rows[0].id;
      }
    } catch {
      /* fall through to memory */
    }
  }
  const id = crypto.randomUUID();
  memoryReports.set(id, { id, input, result, created_at: new Date().toISOString() });
  return id;
}

export async function getReport(
  id: string,
): Promise<{ input: EstimateInput; result: EstimateSuccess; createdAt: string } | null> {
  if (dbConfigured) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=id,input,result,created_at&limit=1`,
        { headers: headers(), cache: "no-store" },
      );
      if (res.ok) {
        const rows = (await res.json()) as StoredReport[];
        const row = rows[0];
        if (row) {
          return {
            input: row.input as EstimateInput,
            result: row.result as EstimateSuccess,
            createdAt: row.created_at ?? new Date().toISOString(),
          };
        }
      }
    } catch {
      /* fall through to memory */
    }
  }
  const mem = memoryReports.get(id);
  if (!mem) return null;
  return {
    input: mem.input as EstimateInput,
    result: mem.result as EstimateSuccess,
    createdAt: mem.created_at ?? new Date().toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Writes                                                               */
/* ------------------------------------------------------------------ */

export interface InsertResult {
  ok: boolean;
  duplicate?: boolean;
}

async function post(table: string, payload: unknown, prefer = "return=minimal"): Promise<Response | null> {
  if (!dbConfigured) return null;
  try {
    return await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: headers({ Prefer: prefer }),
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch {
    return null;
  }
}

export async function insertObservation(payload: {
  locality_id: string;
  bhk: number;
  carpet_area_sqft: number;
  furnishing: string;
  bathrooms: number;
  parking: boolean;
  monthly_rent: number;
  observed_on: string;
  verification_status: "pending";
  source_type: "user";
  building?: string;
  source_note?: string;
}): Promise<InsertResult> {
  const res = await post("rental_observations", payload);
  if (!res) {
    // No DB: accept locally so the flow completes in preview environments.
    return { ok: true };
  }
  if (res.status === 409) return { ok: false, duplicate: true };
  return { ok: res.ok };
}

export async function insertWaitlist(payload: {
  email: string;
  locality_id?: string | null;
  consent: true;
}): Promise<InsertResult> {
  const res = await post("waitlist", payload);
  if (!res) return { ok: true };
  if (res.status === 409) return { ok: false, duplicate: true };
  return { ok: res.ok };
}

export async function insertFeedback(payload: {
  report_id: string;
  vote: "positive" | "negative";
  note?: string;
}): Promise<InsertResult> {
  const res = await post("feedback", payload);
  if (!res) return { ok: true };
  return { ok: res.ok };
}

export async function insertEvent(payload: {
  name: string;
  path?: string;
  props?: Record<string, unknown>;
}): Promise<void> {
  await post("events", payload);
}
