"use client";
// The newsletter box at the top of the footer.
// Signed in: one click, using the account email. Not signed in: an email box,
// then a confirmation email (they're only subscribed once they confirm).
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useT } from "@/i18n/client";

type State =
  | { kind: "loading" }
  | { kind: "signedIn"; status: "pending" | "subscribed" | "unsubscribed" | null }
  | { kind: "signedOut" }
  | { kind: "checkInbox" };

export function NewsletterSignup() {
  const t = useT();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/newsletter", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { signedIn: boolean; status: "pending" | "subscribed" | "unsubscribed" | null }) => {
        if (live) setState(d.signedIn ? { kind: "signedIn", status: d.status } : { kind: "signedOut" });
      })
      .catch(() => live && setState({ kind: "signedOut" }));
    return () => {
      live = false;
    };
  }, []);

  async function send(body: Record<string, string>) {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = (await r.json().catch(() => ({}))) as { status?: string; error?: string };
      if (!r.ok) {
        setError(d.error ?? t("newsletter.error"));
        return;
      }
      if (d.status === "subscribed") setState({ kind: "signedIn", status: "subscribed" });
      else setState({ kind: "checkInbox" });
    } catch {
      setError(t("newsletter.error"));
    } finally {
      setBusy(false);
    }
  }

  function subscribeVisitor(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void send({ email: String(form.get("email") ?? ""), website: String(form.get("website") ?? "") });
  }

  const button =
    "inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60";

  return (
    <section aria-labelledby="newsletter-title" className="border-b border-line">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-6 sm:px-6">
        <div className="min-w-0 max-w-[36rem]">
          {/* A labelled region rather than a heading, so it doesn't join every page's outline. */}
          <p id="newsletter-title" className="font-display text-lg font-bold text-navy">
            {t("newsletter.title")}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t("newsletter.pitch")}</p>
        </div>

        {/* The same height in every state, so the footer doesn't jump while it loads. */}
        <div className="flex min-h-11 w-full flex-col justify-center sm:w-auto" aria-live="polite">
          {state.kind === "loading" ? null : state.kind === "signedIn" && state.status === "subscribed" ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
              <span className="inline-flex items-center gap-2 font-semibold">
                <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 text-mint-ink" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                </svg>
                {t("newsletter.subscribed")}
              </span>
              <Link href="/account#emails" className="text-muted underline underline-offset-4 hover:text-brand">
                {t("newsletter.manage")}
              </Link>
            </p>
          ) : state.kind === "signedIn" ? (
            <button type="button" className={button} disabled={busy} onClick={() => void send({})}>
              {busy ? t("newsletter.working") : t("newsletter.oneClick")}
            </button>
          ) : state.kind === "checkInbox" ? (
            <p className="text-sm font-semibold text-ink">{t("newsletter.checkInbox")}</p>
          ) : (
            <form onSubmit={subscribeVisitor} className="flex w-full flex-wrap gap-2 sm:w-auto" noValidate={false}>
              <label htmlFor="newsletter-email" className="sr-only">
                {t("newsletter.emailLabel")}
              </label>
              <input
                id="newsletter-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder={t("newsletter.emailPlaceholder")}
                className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm text-ink placeholder:text-muted sm:w-64 sm:flex-none"
              />
              {/* Hidden from people; bots fill it in. */}
              <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
              <button type="submit" className={button} disabled={busy}>
                {busy ? t("newsletter.working") : t("newsletter.subscribe")}
              </button>
            </form>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
