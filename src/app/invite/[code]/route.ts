// An invite link: bugglelearn.com/invite/<code>. Remembers who invited the
// visitor for 30 days, then takes them to sign up. Someone already signed in
// just goes to their dashboard: invites are for new accounts.
import { NextResponse } from "next/server";
import { currentSession } from "@/auth";
import { cleanInviteCode, INVITE_COOKIE } from "@/server/points";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = cleanInviteCode(raw);
  const url = new URL(request.url);
  if (await currentSession().catch(() => null)) return NextResponse.redirect(new URL("/dashboard", url));
  const response = NextResponse.redirect(new URL("/sign-up", url));
  if (code)
    response.cookies.set(INVITE_COOKIE, code, {
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      httpOnly: true,
      sameSite: "lax",
      secure: url.protocol === "https:",
    });
  return response;
}
