"use client";
// After signing out or deleting an account, clears what this browser kept for
// the learner: their Career Visibility Playbook copy. Nothing else is touched.
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { CLEAR_DEVICE_COOKIE, PLAYBOOK_STORAGE_PREFIX } from "@/lib/device";

export function ClearDeviceOnSignOut() {
  // Signing out moves to another page without reloading, so check after each move.
  const pathname = usePathname();
  useEffect(() => {
    if (!document.cookie.split("; ").includes(`${CLEAR_DEVICE_COOKIE}=1`)) return;
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith(PLAYBOOK_STORAGE_PREFIX)) localStorage.removeItem(key);
    } catch {}
    document.cookie = `${CLEAR_DEVICE_COOKIE}=; path=/; max-age=0; samesite=lax`;
  }, [pathname]);
  return null;
}
