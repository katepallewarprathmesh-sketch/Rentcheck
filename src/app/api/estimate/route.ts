import { estimateRent } from "@/engine/estimate";
import { getObservations, saveReport } from "@/lib/db";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { validateEstimateBody } from "@/lib/validation";
import { getLocalityById } from "@/data/access";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limit = rateLimit(`estimate:${clientIp(req)}`, 30, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateEstimateBody(body);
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

  const observations = await getObservations();
  const result = estimateRent(parsed.value, observations);

  if (!result.ok) {
    return Response.json(
      {
        ...result,
        locality: { id: locality.id, name: locality.name, city: locality.city, slug: locality.slug },
      },
      { status: 200 },
    );
  }

  const reportId = await saveReport(parsed.value, result);

  return Response.json({
    ...result,
    reportId,
    locality: { id: locality.id, name: locality.name, city: locality.city, slug: locality.slug },
  });
}
