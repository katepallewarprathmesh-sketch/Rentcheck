import { insertEvent, insertWaitlist } from "@/lib/db";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { validateWaitlistBody } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limit = rateLimit(`waitlist:${clientIp(req)}`, 8, 60_000);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateWaitlistBody(body);
  if (!parsed.ok) {
    return Response.json(
      { error: "Validation failed", fields: parsed.errors },
      { status: 422 },
    );
  }

  const result = await insertWaitlist({
    email: parsed.value.email,
    locality_id: parsed.value.localityId ?? null,
    consent: true,
  });

  if (!result.ok && !result.duplicate) {
    return Response.json(
      { error: "Couldn't add you to the list. Please try again." },
      { status: 500 },
    );
  }

  if (!result.duplicate) {
    await insertEvent({
      name: "waitlist_signup",
      path: "/waitlist",
      props: { localityId: parsed.value.localityId ?? null },
    });
  }

  // Always a generic success: never reveal whether an email is on the list.
  return Response.json({ ok: true, duplicate: Boolean(result.duplicate) }, { status: 201 });
}
