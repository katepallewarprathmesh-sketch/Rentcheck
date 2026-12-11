#!/usr/bin/env node
/**
 * Push the generated seed dataset to Supabase.
 * Requires SUPABASE_URL and SUPABASE_SERVICE_KEY in the environment.
 * Idempotent: uses upsert on primary key.
 */
import { readFileSync } from "node:fs";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_KEY");
  process.exit(1);
}

function parseTsArray(file, exportName) {
  const src = readFileSync(file, "utf8");
  const decl = src.indexOf(`export const ${exportName}`);
  if (decl === -1) throw new Error(`${exportName} not found in ${file}`);
  const assign = src.indexOf("= [", decl);
  if (assign === -1) throw new Error(`array literal not found for ${exportName}`);
  const start = assign + 2;
  const end = src.lastIndexOf("]");
  return JSON.parse(src.slice(start, end + 1));
}

const localities = parseTsArray("src/data/localities.ts", "LOCALITIES");
const observations = parseTsArray("src/data/observations.ts", "OBSERVATIONS");

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
  Prefer: "resolution=merge-duplicates,return=minimal",
};

async function push(table, rows) {
  const BATCH = 100;
  let sent = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const res = await fetch(`${url}/rest/v1/${table}?on_conflict=id`, {
      method: "POST",
      headers,
      body: JSON.stringify(batch),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`${table} upsert failed ${res.status}: ${text.slice(0, 400)}`);
    }
    sent += batch.length;
  }
  console.log(`  ${table}: ${sent} rows`);
}

await push(
  "localities",
  localities.map((l) => ({
    id: l.id,
    city: l.city,
    name: l.name,
    slug: l.slug,
    active: l.active,
    intro: l.intro ?? null,
  })),
);

const validLocalityIds = new Set(localities.map((l) => l.id));
await push(
  "rental_observations",
  observations
    .filter((o) => validLocalityIds.has(o.localityId))
    .map((o) => ({
      id: o.id,
      locality_id: o.localityId,
      bhk: o.bhk,
      carpet_area_sqft: o.carpetAreaSqft,
      furnishing: o.furnishing,
      bathrooms: o.bathrooms,
      parking: o.parking,
      monthly_rent: o.monthlyRent,
      observed_on: o.observedOn,
      verification_status: o.verificationStatus,
      source_type: o.sourceType,
    })),
);

// Verify
const countRes = await fetch(
  `${url}/rest/v1/rental_observations?select=id&limit=1`,
  {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Prefer: "count=exact",
      Range: "0-0",
    },
  },
);
const range = countRes.headers.get("content-range");
console.log(`DB observation count: ${range ?? "unknown"}`);
