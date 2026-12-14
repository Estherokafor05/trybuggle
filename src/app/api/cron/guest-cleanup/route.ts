// Daily clean-up of anonymous guest results with no activity for 12 months.
// Called by Vercel Cron, which sends "Authorization: Bearer <CRON_SECRET>".
import { deleteStaleGuests } from "@/server/accounts";
import { cronAuthorised, privateHeaders } from "@/server/request";

export async function GET(request: Request) {
  if (!cronAuthorised(request))
    return Response.json({ error: "Not allowed" }, { status: 401, headers: privateHeaders });
  try {
    const deleted = await deleteStaleGuests();
    return Response.json({ deleted }, { headers: privateHeaders });
  } catch {
    return Response.json({ error: "Clean-up failed" }, { status: 503, headers: privateHeaders });
  }
}
