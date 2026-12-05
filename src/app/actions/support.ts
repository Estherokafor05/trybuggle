"use server";
// Support requests from learners and visitors.
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentSession } from "@/auth";
import { track } from "@/server/activity";
import { siteOrigin } from "@/server/site";
import { createTicket, learnerClose, learnerReply, senderHash } from "@/server/support";

async function sender() {
  const list = await headers();
  return senderHash(list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || null);
}

export async function createTicketAction(form: FormData) {
  const session = await currentSession();
  const learner = session?.user?.id ? { id: session.user.id, email: session.user.email, name: session.user.name } : null;
  const out = await createTicket(
    {
      learner,
      email: form.get("email"),
      name: form.get("name"),
      category: form.get("category"),
      subject: form.get("subject"),
      body: form.get("body"),
      org: form.get("org"),
      trap: form.get("website"),
      sender: learner ? null : await sender(),
    },
    await siteOrigin(),
  );
  if ("error" in out) redirect(`/support?error=${encodeURIComponent(out.error)}#contact`);
  await track("support.request_sent", {
    user: learner?.id ?? null,
    email: learner ? null : String(form.get("email") ?? ""),
    target: `#${out.number}`,
    details: { title: String(form.get("subject") ?? "").slice(0, 120), category: String(form.get("category") ?? "") },
  });
  if (learner) {
    revalidatePath("/support/requests");
    redirect(`/support/requests/${out.number}?notice=sent`);
  }
  redirect(`/support?sent=${out.number}#contact`);
}

async function learner(back: string) {
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(back)}`);
  return session.user;
}

export async function replyTicketAction(form: FormData) {
  const number = String(form.get("number") ?? "").replace(/\D/g, "");
  const back = `/support/requests/${number}`;
  const user = await learner(back);
  const out = await learnerReply({ id: user.id, email: user.email, name: user.name }, number, form.get("body"), await siteOrigin());
  if (!("error" in out)) await track("support.replied", { user: user.id, target: `#${number}` });
  revalidatePath(back);
  revalidatePath("/support/requests");
  redirect("error" in out ? `${back}?error=${encodeURIComponent(out.error)}#reply` : `${back}?notice=replied#reply`);
}

export async function closeTicketAction(form: FormData) {
  const number = String(form.get("number") ?? "").replace(/\D/g, "");
  const back = `/support/requests/${number}`;
  const user = await learner(back);
  await learnerClose(user.id, number);
  await track("support.closed", { user: user.id, target: `#${number}` });
  revalidatePath(back);
  revalidatePath("/support/requests");
  redirect(`${back}?notice=closed`);
}
