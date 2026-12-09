"use client";
// Keeps people signed in while they use Buggle Learn. A sign-in lasts 7 days
// from the last time it was used. Pages are drawn on the server, which can't
// refresh the sign-in cookie, so the browser asks for it about every 6 hours
// while someone is using the site. Signed-out visitors get nothing back.
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const EVERY = 6 * 60 * 60 * 1000;
const KEY = "buggle-signin-checked";

function refresh(admin: boolean) {
  let last = 0;
  try {
    last = Number(localStorage.getItem(admin ? `${KEY}-admin` : KEY)) || 0;
  } catch {}
  if (Date.now() - last < EVERY) return;
  try {
    localStorage.setItem(admin ? `${KEY}-admin` : KEY, String(Date.now()));
  } catch {}
  fetch(admin ? "/api/admin-auth/get-session" : "/api/auth/get-session", { credentials: "same-origin", cache: "no-store" }).catch(() => {});
}

export function KeepSignedIn() {
  const admin = (usePathname() ?? "").startsWith("/admin");
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      refresh(false);
      if (admin) refresh(true);
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [admin]);
  return null;
}
