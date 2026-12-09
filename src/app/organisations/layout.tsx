import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ORGANISATIONS_OPEN } from "@/lib/features";

// Organisations aren't open yet (see src/lib/features.ts): these pages answer "Page not found" until they are.
export default function OrganisationsGate({
  children,
}: {
  children: ReactNode;
}) {
  if (!ORGANISATIONS_OPEN) notFound();
  return children;
}
