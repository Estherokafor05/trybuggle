// The footer's newsletter box.
// GET: whether the visitor is signed in and already subscribed.
// POST: subscribe. Signed in: straight away, with the account email.
//       Not signed in: a confirmation email first (double opt-in).
import { currentSession } from "@/auth";
import { newsletterStatus, subscribeLearner, subscribeVisitor } from "@/server/newsletter";
import { origin as requestOrigin } from "@/server/request-origin";
import { privateHeaders, sameOrigin, smallJSON } from "@/server/request";
import { siteOrigin } from "@/server/site";
import { track } from "@/server/activity";

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ signedIn: false, status: null }, { headers: privateHeaders });
  const status = await newsletterStatus(session.user.id).catch(() => null);
  return Response.json({ signedIn: true, status }, { headers: privateHeaders });
}

export async function POST(request: Request) {
  // Subscribing records consent, so only this site's own pages may ask.
  if (!sameOrigin(request)) return Response.json({ error: "Not allowed." }, { status: 403, headers: privateHeaders });
  const body = ((await smallJSON(request, 1000).catch(() => ({}))) ?? {}) as { email?: unknown; website?: unknown };
  const session = await currentSession();
  if (session) {
    await subscribeLearner(session.user.id, "footer");
    await track("newsletter.subscribed", { user: session.user.id, details: { source: "footer" } });
    return Response.json({ status: "subscribed" }, { headers: privateHeaders });
  }
  // A hidden field people never see: bots fill it in. Answer as if it worked.
  if (typeof body.website === "string" && body.website) return Response.json({ status: "pending" }, { headers: privateHeaders });
  const email = typeof body.email === "string" ? body.email : "";
  const { ip } = await requestOrigin();
  const result = await subscribeVisitor(email, await siteOrigin(), ip);
  if (!result.ok) {
    const status = result.reason === "TOO_MANY_REQUESTS" ? 429 : 400;
    const error = result.reason === "TOO_MANY_REQUESTS" ? "Too many tries. Please try again in an hour." : "Please enter a valid email address.";
    return Response.json({ error }, { status, headers: privateHeaders });
  }
  await track("newsletter.confirmation_sent", { details: { source: "visitor" } });
  return Response.json({ status: "pending" }, { headers: privateHeaders });
}
