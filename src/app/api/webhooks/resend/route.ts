// Resend tells us when a newsletter contact unsubscribes (from the link in an
// edition) or is deleted, so the site's switches show the truth. Signed with
// RESEND_WEBHOOK_SECRET; anything unsigned or stale is refused.
import { applyWebhookEvent, verifyWebhook } from "@/server/newsletter";

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return new Response("Not set up", { status: 503 });
  const body = await request.text();
  if (body.length > 100_000) return new Response("Too large", { status: 413 });
  const h = request.headers;
  const ok = verifyWebhook(
    secret,
    {
      id: h.get("svix-id") ?? h.get("webhook-id"),
      timestamp: h.get("svix-timestamp") ?? h.get("webhook-timestamp"),
      signature: h.get("svix-signature") ?? h.get("webhook-signature"),
    },
    body,
  );
  if (!ok) return new Response("Bad signature", { status: 401 });
  let event: { type?: string; data?: { email?: string; unsubscribed?: boolean } };
  try {
    event = JSON.parse(body);
  } catch {
    return new Response("Bad body", { status: 400 });
  }
  await applyWebhookEvent(event);
  return Response.json({ ok: true });
}
