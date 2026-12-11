import { insertEvent } from "@/lib/db";

export const runtime = "nodejs";

const ALLOWED = new Set([
  "page_view",
  "locality_selected",
  "estimator_started",
  "estimator_completed",
  "rent_estimate_generated",
]);

export async function POST(req: Request) {
  let body: { name?: unknown; path?: unknown; props?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  if (typeof body.name !== "string" || !ALLOWED.has(body.name)) {
    return Response.json({ ok: false }, { status: 400 });
  }

  await insertEvent({
    name: body.name,
    path: typeof body.path === "string" ? body.path.slice(0, 200) : undefined,
    props:
      typeof body.props === "object" && body.props !== null
        ? (body.props as Record<string, unknown>)
        : undefined,
  });

  return Response.json({ ok: true });
}
