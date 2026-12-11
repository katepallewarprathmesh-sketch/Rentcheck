import { insertEvent, insertObservation } from "@/lib/db";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { validateObservationBody } from "@/lib/validation";
import { getLocalityById } from "@/data/access";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limit = rateLimit(`obs:${clientIp(req)}`, 10, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateObservationBody(body);
  if (!parsed.ok) {
    return Response.json(
      { error: "Validation failed", fields: parsed.errors },
      { status: 422 },
    );
  }

  const locality = getLocalityById(parsed.value.localityId);
  if (!locality) {
    return Response.json(
      {
        error: "Unsupported locality",
        fields: [{ field: "localityId", message: "We're not covering this locality yet." }],
      },
      { status: 422 },
    );
  }

  const observedOn = parsed.value.observedOn ?? new Date().toISOString().slice(0, 10);

  const result = await insertObservation({
    locality_id: parsed.value.localityId,
    bhk: parsed.value.bhk,
    carpet_area_sqft: parsed.value.carpetAreaSqft,
    furnishing: parsed.value.furnishing,
    bathrooms: parsed.value.bathrooms,
    parking: parsed.value.parking,
    monthly_rent: parsed.value.monthlyRent,
    observed_on: observedOn,
    verification_status: "pending",
    source_type: "user",
    building: parsed.value.building,
    source_note: parsed.value.sourceNote,
  });

  if (result.duplicate) {
    // Dedupe-safe response: the user's information is already represented.
    return Response.json(
      { ok: true, duplicate: true, message: "We already have a matching observation. Thanks!" },
      { status: 200 },
    );
  }

  if (!result.ok) {
    return Response.json(
      { error: "Couldn't save your observation. Please try again." },
      { status: 500 },
    );
  }

  await insertEvent({
    name: "property_submitted",
    path: "/contribute",
    props: { localityId: parsed.value.localityId, bhk: parsed.value.bhk },
  });

  return Response.json({ ok: true }, { status: 201 });
}
