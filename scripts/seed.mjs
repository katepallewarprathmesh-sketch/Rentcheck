#!/usr/bin/env node
/**
 * Deterministic seed generator for RentCheck.
 * Emits:
 *   src/data/localities.ts
 *   src/data/observations.ts
 *   supabase/migrations/002_seed.sql
 *
 * Base rents are modelled on Pune's 2026 rental market for semi-furnished
 * flats (₹/month). Jitter is seeded so every run produces identical output.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

// mulberry32 — tiny deterministic PRNG
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LOCALITIES = [
  {
    slug: "baner",
    name: "Baner",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e01",
    base: { 1: 23000, 2: 34000, 3: 52000, 4: 74000 },
    area: { 1: 600, 2: 870, 3: 1220, 4: 1650 },
    seed: 11,
    intro:
      "Baner is one of Pune's most in-demand rental neighbourhoods — a mix of IT offices, cafés and older residential societies west of the city centre. Two-bedroom flats dominate supply, and rents step up sharply as you move closer to Balewadi High Street and the Mumbai–Bengaluru highway.",
  },
  {
    slug: "wakad",
    name: "Wakad",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e02",
    base: { 1: 18500, 2: 26500, 3: 40000, 4: 56000 },
    area: { 1: 570, 2: 820, 3: 1150, 4: 1550 },
    seed: 23,
    intro:
      "Wakad is the go-to rental belt for people working in Hinjewadi's IT parks. Large gated societies built over the last 15 years keep supply healthy, and rents are typically 15–20% lower than Baner for the same configuration.",
  },
  {
    slug: "hinjewadi",
    name: "Hinjewadi",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e03",
    base: { 1: 17500, 2: 25000, 3: 37000, 4: 52000 },
    area: { 1: 560, 2: 800, 3: 1120, 4: 1500 },
    seed: 37,
    intro:
      "Hinjewadi wraps around the Rajiv Gandhi Infotech Park's three phases. Rentals here are driven almost entirely by IT-company hiring cycles, with studio and 1BHK stock concentrated in the newer towers and family 2BHKs in Phases 2 and 3.",
  },
  {
    slug: "kothrud",
    name: "Kothrud",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e04",
    base: { 1: 20000, 2: 28000, 3: 42000, 4: 60000 },
    area: { 1: 590, 2: 840, 3: 1180, 4: 1600 },
    seed: 41,
    intro:
      "Kothrud is an old, settled west-Pune family neighbourhood. Older buildings trade lower rent for larger carpet areas, and the Karve Road / Paud Road corridor keeps it connected to the city even with the metro.",
  },
  {
    slug: "viman-nagar",
    name: "Viman Nagar",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e05",
    base: { 1: 24000, 2: 33500, 3: 50000, 4: 70000 },
    area: { 1: 610, 2: 880, 3: 1250, 4: 1680 },
    seed: 53,
    intro:
      "Viman Nagar sits beside the airport and the Phoenix Marketcity retail district. It is the priciest of the eastern localities we cover, popular with airline staff, students at nearby colleges and professionals working from the airport corridor.",
  },
  {
    slug: "kharadi",
    name: "Kharadi",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e06",
    base: { 1: 21000, 2: 30500, 3: 45000, 4: 63000 },
    area: { 1: 590, 2: 850, 3: 1200, 4: 1620 },
    seed: 67,
    intro:
      "Kharadi is east Pune's IT hub, anchored by EON Free Zone and the World Trade Center. New towers along the Kharadi–Kesnand belt have added a lot of 2BHK supply in the last three years, which keeps asking rents competitive.",
  },
  {
    slug: "hadapsar",
    name: "Hadapsar",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e07",
    base: { 1: 17000, 2: 24000, 3: 36000, 4: 50000 },
    area: { 1: 560, 2: 790, 3: 1100, 4: 1480 },
    seed: 79,
    intro:
      "Hadapsar is a large south-eastern residential district around Magarpatta and the SP Infocity tech campus. It offers some of the lowest rents of any IT-adjacent locality in Pune, at the cost of a longer commute to the west.",
  },
  {
    slug: "shivajinagar",
    name: "Shivajinagar",
    id: "0b6f8a5e-1e0a-4b7e-9c1a-2a3b4c5d6e08",
    base: { 1: 22000, 2: 31000, 3: 46000, 4: 65000 },
    area: { 1: 570, 2: 820, 3: 1150, 4: 1560 },
    seed: 89,
    intro:
      "Shivajinagar is central Pune — walkable to Deccan, JM Road and the university belt. Buildings are older and parking is scarce, but for students and central-city professionals the location premium is real.",
  },
];

const FURNISHINGS = [
  { value: "unfurnished", mult: 0.88, weight: 0.32 },
  { value: "semi-furnished", mult: 1.0, weight: 0.44 },
  { value: "fully-furnished", mult: 1.12, weight: 0.24 },
];

// Fixed "today" for the seed so the dataset is reproducible.
const ASOF = new Date("2026-12-11T00:00:00Z");

function isoDaysAgo(days) {
  const d = new Date(ASOF.getTime() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

function pickWeighted(rng, items) {
  const r = rng();
  let acc = 0;
  for (const it of items) {
    acc += it.weight;
    if (r <= acc) return it;
  }
  return items[items.length - 1];
}

function uuidLike(rng) {
  const hex = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < 32; i++) s += hex[Math.floor(rng() * 16)];
  return s;
}

const observations = [];
let counter = 0;

// Deterministic, RFC-4122-shaped UUIDs (version 4 variant) for reproducibility.
function seedUuid(n) {
  const hex = n.toString(16).padStart(12, "0");
  const rng = mulberry32(n * 2654435761);
  const seg = (len) =>
    Array.from({ length: len }, () => "0123456789abcdef"[Math.floor(rng() * 16)]).join("");
  return `9e3c7d10-4a2b-4${seg(3)}-8${seg(3)}-${hex}`;
}

for (const loc of LOCALITIES) {
  const rng = mulberry32(loc.seed);
  const targets = [
    { bhk: 1, count: 8 },
    { bhk: 2, count: 10 },
    { bhk: 3, count: 6 },
    { bhk: 4, count: 3 },
  ];

  for (const t of targets) {
    for (let i = 0; i < t.count; i++) {
      counter++;
      const furn = pickWeighted(rng, FURNISHINGS);
      const areaJitter = 0.9 + rng() * 0.22; // 0.90–1.12
      const area = Math.round((loc.area[t.bhk] * areaJitter) / 10) * 10;
      const jitter = 0.92 + rng() * 0.16; // ±8% market noise
      const rentRaw =
        loc.base[t.bhk] *
        furn.mult *
        Math.pow(area / loc.area[t.bhk], 0.8) *
        jitter;
      const rent = Math.round(rentRaw / 500) * 500;
      const parking = rng() < (t.bhk >= 2 ? 0.85 : 0.55);
      const bathrooms = t.bhk === 1 ? (rng() < 0.75 ? 1 : 2) : t.bhk;
      // Spread observation dates over the last ~14 months; ~12% stale (>270d)
      const daysAgo = Math.floor(Math.pow(rng(), 1.35) * 430);
      const roll = rng();
      let verification_status;
      let source_type;
      if (roll < 0.62) {
        verification_status = "verified";
        source_type = "manual";
      } else if (roll < 0.92) {
        verification_status = "pending";
        source_type = "user";
      } else {
        verification_status = "verified";
        source_type = "user";
      }

      observations.push({
        id: seedUuid(counter),
        locality_id: loc.id,
        bhk: t.bhk,
        carpet_area_sqft: area,
        furnishing: furn.value,
        bathrooms,
        parking,
        monthly_rent: rent,
        observed_on: isoDaysAgo(daysAgo),
        verification_status,
        source_type,
      });
    }
  }
}

// ---------- emit TypeScript ----------
const localitiesTs = `// GENERATED by scripts/seed.mjs — do not edit by hand.
import type { Locality } from "@/types";

export const LOCALITIES: Locality[] = ${JSON.stringify(
  LOCALITIES.map((l) => ({
    id: l.id,
    city: "Pune",
    name: l.name,
    slug: l.slug,
    active: true,
    intro: l.intro,
  })),
  null,
  2,
)};
`;

const FURN_INDEX = { unfurnished: 0, "semi-furnished": 1, "fully-furnished": 2 };
const VER_INDEX = { pending: 0, verified: 1, rejected: 2 };
const SRC_INDEX = { manual: 0, user: 1 };

const rows = observations.map((o) => [
  LOCALITIES.findIndex((l) => l.id === o.locality_id),
  o.bhk,
  o.carpet_area_sqft,
  FURN_INDEX[o.furnishing],
  o.bathrooms,
  o.parking ? 1 : 0,
  o.monthly_rent,
  Number(o.observed_on.replaceAll("-", "")),
  VER_INDEX[o.verification_status],
  SRC_INDEX[o.source_type],
]);

// Rows are [localityIndex, bhk, sqft, furnishing, bathrooms, parking,
//           rent, YYYYMMDD, verification, source].
const rowsFormatted = rows.map((r) => `  [${r.join(",")}],`).join("\n");

const observationsTs = `// GENERATED by scripts/seed.mjs — do not edit by hand.
// Compact rows keep the bundle small; OBSERVATIONS is the expanded records.
import type { Furnishing, Observation, SourceType, VerificationStatus } from "@/types";

const LOCALITY_IDS = ${JSON.stringify(LOCALITIES.map((l) => l.id))};

const FURNISHING: Furnishing[] = ["unfurnished", "semi-furnished", "fully-furnished"];
const VERIFICATION: VerificationStatus[] = ["pending", "verified", "rejected"];
const SOURCE: SourceType[] = ["manual", "user"];

type Row = [number, number, number, number, number, number, number, number, number, number];

const ROWS: Row[] = [
${rowsFormatted}
];

export const OBSERVATIONS: Observation[] = ROWS.map((r, i) => {
  const s = String(r[7]);
  return {
    id: \`seed-\${String(i + 1).padStart(4, "0")}\`,
    localityId: LOCALITY_IDS[r[0]],
    bhk: r[1],
    carpetAreaSqft: r[2],
    furnishing: FURNISHING[r[3]],
    bathrooms: r[4],
    parking: r[5] === 1,
    monthlyRent: r[6],
    observedOn: \`\${s.slice(0, 4)}-\${s.slice(4, 6)}-\${s.slice(6, 8)}\`,
    verificationStatus: VERIFICATION[r[8]],
    sourceType: SOURCE[r[9]],
  };
});
`;

mkdirSync(join(root, "src/data"), { recursive: true });
writeFileSync(join(root, "src/data/localities.ts"), localitiesTs);
writeFileSync(join(root, "src/data/observations.ts"), observationsTs);

// ---------- emit SQL ----------
const esc = (s) => String(s).replaceAll("'", "''");
const sql = [];
sql.push("-- GENERATED by scripts/seed.mjs — do not edit by hand.");
sql.push("-- Seed localities and rental observations for RentCheck (Pune).");
sql.push("");
sql.push(
  "insert into public.localities (id, city, name, slug, active, intro) values",
);
sql.push(
  LOCALITIES.map(
    (l) =>
      `  ('${l.id}', 'Pune', '${esc(l.name)}', '${l.slug}', true, '${esc(l.intro)}')`,
  ).join(",\n") + ";",
);
sql.push("");
sql.push("insert into public.rental_observations (id, locality_id, bhk, carpet_area_sqft, furnishing, bathrooms, parking, monthly_rent, observed_on, verification_status, source_type) values");
sql.push(
  observations
    .map(
      (o) =>
        `  ('${o.id}', '${o.locality_id}', ${o.bhk}, ${o.carpet_area_sqft}, '${o.furnishing}', ${o.bathrooms}, ${o.parking}, ${o.monthly_rent}, '${o.observed_on}', '${o.verification_status}', '${o.source_type}')`,
    )
    .join(",\n") + ";",
);
sql.push("");
mkdirSync(join(root, "supabase/migrations"), { recursive: true });
writeFileSync(join(root, "supabase/migrations/002_seed.sql"), sql.join("\n"));

console.log(
  `Seeded ${LOCALITIES.length} localities and ${observations.length} observations.`,
);
