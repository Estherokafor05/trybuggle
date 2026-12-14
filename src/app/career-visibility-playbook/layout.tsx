import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";

export const metadata={manifest:"/career-visibility-playbook/app.webmanifest"};

// The Career Visibility Playbook isn't open yet (see src/lib/features.ts): its
// pages answer "Page not found" until it is.
export default function CareerPlaybookLayout({ children }: { children: ReactNode }) {
  if (!CAREER_PLAYBOOK_OPEN) notFound();
  return children;
}
