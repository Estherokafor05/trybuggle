import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";
import { validInputs } from "@/lib/playbook/assistant";
import { isOpen } from "@/lib/playbook/rules";
import { db } from "@/server/database";
import { completedSteps } from "@/server/playbook";
import { suggest } from "@/server/playbook-ai";
import { learnerId, privateHeaders, sameOrigin, smallJSON } from "@/server/request";

const reply = (status: number, body: object = {}) => Response.json(body, { status, headers: privateHeaders });

// A single atomic counter per learner, shared across instances. No answers in the log.
async function takeTurn(user: string) {
  const key = "playbook-ai:" + user;
  const now = Date.now();
  const rows = await db()`
    INSERT INTO auth_rate_limit (id, key, count, "lastRequest") VALUES (${key}, ${key}, 1, ${now})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN auth_rate_limit."lastRequest" <= ${now - 3600000} THEN 1 ELSE auth_rate_limit.count + 1 END,
      "lastRequest" = CASE WHEN auth_rate_limit."lastRequest" <= ${now - 3600000} THEN ${now} ELSE auth_rate_limit."lastRequest" END
    WHERE auth_rate_limit.count < 10 OR auth_rate_limit."lastRequest" <= ${now - 3600000}
    RETURNING count`;
  return rows.length > 0;
}

export async function POST(request: Request) {
  if (!CAREER_PLAYBOOK_OPEN) return reply(404);
  if (!sameOrigin(request)) return reply(403);
  const user = await learnerId();
  if (!user) return reply(401);
  const body = await smallJSON(request, 128_000).catch(() => null);
  const task = body?.task;
  if ((task !== "audit" && task !== "position") || !validInputs(task, body.data)) return reply(400);
  try {
    if (task === "position" && !isOpen(2, await completedSteps(user))) return reply(403);
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key?.trim()) {
      console.warn("Playbook Claude key is missing");
      return reply(503);
    }
    if (!(await takeTurn(user))) return reply(429);
    return reply(200, await suggest(task, body.data, key.trim()));
  } catch {
    return reply(503);
  }
}
