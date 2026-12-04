"use server";
// Gifts: buying one for a friend, using a gift code, and refunding an unused gift.
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { currentSession } from "@/auth";
import { redeemGift, refundGifts, startGiftCheckout } from "@/server/gifts";
import { siteOrigin } from "@/server/site";

async function learner(back: string) {
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(back)}`);
  return session.user;
}
const fail = (error: string, part: "buy" | "redeem" | "your-gifts") => {
  revalidatePath("/gift");
  return `/gift?error=${encodeURIComponent(error)}&part=${part}#${part}`;
};

export async function buyGiftAction(form: FormData) {
  const user = await learner("/gift#buy");
  let url: string;
  try {
    const out = await startGiftCheckout(
      user,
      { what: form.get("what"), course: form.get("course"), forName: form.get("forName"), message: form.get("message"), code: form.get("code") },
      await siteOrigin(),
    );
    if ("error" in out) redirect(fail(out.error, "buy"));
    url = out.url;
  } catch (error) {
    unstable_rethrow(error);
    redirect(fail("Payments aren't working right now. Please try again shortly.", "buy"));
  }
  revalidatePath("/gift");
  redirect(url);
}

export async function redeemGiftAction(form: FormData) {
  const user = await learner("/gift#redeem");
  const out = await redeemGift(user.id, form.get("code"));
  if ("error" in out) redirect(fail(out.error, "redeem"));
  revalidatePath("/dashboard");
  revalidatePath("/deep-dive");
  if (out.course) {
    revalidatePath(`/learn/${out.course.slug}`);
    redirect(`/learn/${out.course.slug}?notice=gift-redeemed`);
  }
  revalidatePath("/gift");
  redirect(`/gift?notice=all-access-redeemed&until=${encodeURIComponent(out.until!.slice(0, 10))}#redeem`);
}

export async function refundGiftAction(form: FormData) {
  const user = await learner("/gift#your-gifts");
  let result: { error: string } | { ok: true };
  try {
    result = await refundGifts({ learner: user.id }, String(form.get("purchase") ?? ""));
  } catch (error) {
    unstable_rethrow(error);
    result = { error: "The refund couldn't be made right now. Please try again shortly." };
  }
  if ("error" in result) redirect(fail(result.error, "your-gifts"));
  revalidatePath("/gift");
  revalidatePath("/account");
  redirect("/gift?notice=gift-refunded#your-gifts");
}
