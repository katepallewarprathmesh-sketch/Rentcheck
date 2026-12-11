import { insertEvent, insertFeedback } from "@/lib/db";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { validateFeedbackBody } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limit = rateLimit(`feedback:${clientIp(req)}`, 20, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateFeedbackBody(body);
  if (!parsed.ok) {
    return Response.json(
      { error: "Validation failed", fields: parsed.errors },
      { status: 422 },
    );
  }

  const result = await insertFeedback({
    report_id: parsed.value.reportId,
    vote: parsed.value.vote,
    note: parsed.value.note,
  });

  if (!result.ok) {
    return Response.json({ error: "Couldn't save feedback." }, { status: 500 });
  }

  await insertEvent({
    name: "feedback_submitted",
    path: "/report",
    props: { vote: parsed.value.vote },
  });

  return Response.json({ ok: true }, { status: 201 });
}
