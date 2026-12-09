// Who is using the lesson builder: a Buggle Learn admin, or an owner or
// manager of an organisation whose plan includes its own courses. Shared by
// the builder's actions and its upload endpoints.
import { redirect } from "next/navigation";
import { currentSession } from "@/auth";
import { audit, requireAdmin } from "@/server/admin";
import type { Builder } from "@/server/builder";
import { ORGANISATIONS_OPEN } from "@/lib/features";
import { db } from "@/server/database";
import { canManage, isActive, orgForMember, planIncludes } from "@/server/organisations";

export type Actor = {
  builder: Builder;
  base: string;
  label: string;
  log: (action: string, target: string | null, details?: object) => Promise<void>;
  /** Logs at most once every 10 minutes for the same block, so autosaving doesn't fill the log. */
  logOnce: (action: string, target: string | null, details: { block: string; [key: string]: unknown }) => Promise<void>;
};

export async function actorFrom(form: FormData | { get(name: string): unknown }): Promise<Actor | { error: string }> {
  const raw = form.get("actor");
  const who = typeof raw === "string" ? raw.trim() : "";
  if (who === "admin") {
    const admin = await requireAdmin();
    return {
      builder: { kind: "admin", email: admin.user.email },
      base: "/admin/builder",
      label: admin.user.email,
      log: (action, target, details = {}) => audit(admin, action, target, details),
      logOnce: async (action, target, details) => {
        const [recent] = await db()`SELECT 1 FROM admin_audit WHERE admin_id = ${admin.user.id} AND action = ${action}
          AND details->>'block' = ${details.block} AND created_at > now() - interval '10 minutes' LIMIT 1`;
        if (!recent) await audit(admin, action, target, details);
      },
    };
  }
  if (!ORGANISATIONS_OPEN || !/^[a-z0-9-]{1,60}$/.test(who)) return { error: "Reload the page and try again." };
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(`/org/${who}/courses`)}`);
  const found = await orgForMember(who, session.user.id);
  if (!found || !canManage(found.role)) redirect(`/org/${who}`);
  if (!planIncludes(found.org.plan).ownCourses || !isActive(found.org))
    return { error: "Your organisation's plan doesn't include building your own courses. Choose a Platform plan to start." };
  return {
    builder: { kind: "org", orgId: found.org.id, userId: session.user.id },
    base: `/org/${who}/courses`,
    label: session.user.email,
    log: async () => {},
    logOnce: async () => {},
  };
}

