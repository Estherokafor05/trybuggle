"use client";
import Link from "next/link";
import { HtmlLang, useT } from "@/i18n/client";
import { ORGANISATIONS_OPEN } from "@/lib/features";
import { NewsletterSignup } from "@/components/NewsletterSignup";

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="mt-auto border-t border-line bg-white">
      <HtmlLang />
      <NewsletterSignup />
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-4 px-4 py-6 text-sm text-muted sm:px-6">
        <Link href="/" className="font-display font-bold text-navy">
          Buggle Learn
        </Link>
        <span>{t("footer.tagline")}</span>
        <nav aria-label={t("footer.nav")} className="ml-auto flex flex-wrap gap-5">
          <Link href="/curriculum" className="hover:text-brand">
            {t("footer.modules")}
          </Link>
          <Link href="/#how-it-works" className="hover:text-brand">
            {t("footer.howItWorks")}
          </Link>
          {ORGANISATIONS_OPEN && (
            <Link href="/organisations" className="hover:text-brand">
              {t("footer.organisations")}
            </Link>
          )}
          <Link href="/pricing" className="hover:text-brand">
            {t("footer.pricing")}
          </Link>
          <Link href="/gift" className="hover:text-brand">
            {t("footer.gifts")}
          </Link>
          <Link href="/support" className="inline-flex items-center gap-1.5 hover:text-brand">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM7.9 7.8a2.2 2.2 0 0 1 4.2.9c0 1.5-2.1 1.8-2.1 3.1M10 14.2h.01" />
            </svg>
            {t("footer.help")}
          </Link>
          <Link href="/verify" className="hover:text-brand">
            {t("footer.verify")}
          </Link>
          <Link href="/privacy" className="hover:text-brand">
            {t("footer.privacy")}
          </Link>
          <Link href="/terms" className="hover:text-brand">
            {t("footer.terms")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
