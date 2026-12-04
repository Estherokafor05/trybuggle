"use client";
// The help centre's questions, with a search box. Without JavaScript every
// question still shows; the search only hides the ones that don't match.
import Link from "next/link";
import { useMemo, useState } from "react";
import type { HelpTopic } from "@/content/help";

const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ");

export function HelpSearch({ topics }: { topics: HelpTopic[] }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const terms = words(query).split(/\s+/).filter((t) => t.length > 1);
    if (!terms.length) return topics;
    return topics
      .map((t) => ({ ...t, questions: t.questions.filter((q) => terms.every((term) => words(`${t.title} ${q.q} ${q.a}`).includes(term))) }))
      .filter((t) => t.questions.length);
  }, [query, topics]);
  const count = shown.reduce((n, t) => n + t.questions.length, 0);
  return (
    <div>
      <label className="grid max-w-xl gap-1 font-semibold">
        Search the help centre
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="For example: refund, certificate, password"
          className="min-h-12 rounded-full border-2 border-navy/30 bg-white px-5 text-base font-normal text-ink"
        />
      </label>
      <p aria-live="polite" className="mt-2 min-h-5 text-sm text-muted">
        {query.trim() ? (count ? `${count} ${count === 1 ? "answer" : "answers"} found` : "No answers found. Try other words, or send us a request below.") : ""}
      </p>
      {!query.trim() && (
        <nav aria-label="Help topics" className="mt-2 flex flex-wrap gap-2">
          {topics.map((t) => (
            <a key={t.id} href={`#${t.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-navy ring-1 ring-line hover:bg-lavender">
              <span aria-hidden="true">{t.icon}</span> {t.title}
            </a>
          ))}
        </nav>
      )}
      <div className="mt-6 grid gap-6">
        {shown.map((t) => (
          <section key={t.id} id={t.id} aria-labelledby={`${t.id}-title`} className="scroll-mt-24">
            <h2 id={`${t.id}-title`} className="text-xl font-bold">
              <span aria-hidden="true">{t.icon}</span> {t.title}
            </h2>
            <div className="mt-3 grid gap-2">
              {t.questions.map((q) => (
                <details key={q.q} open={Boolean(query.trim())} className="group rounded-2xl bg-white p-4 ring-1 ring-line/70 open:ring-brand/40">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-semibold text-ink">
                    {q.q}
                    <span aria-hidden="true" className="mt-0.5 text-navy transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2 leading-relaxed text-ink">{q.a}</p>
                  {q.link && (
                    <Link href={q.link.href} className="mt-2 inline-flex font-semibold text-navy underline underline-offset-4">
                      {q.link.label} <span aria-hidden="true" className="ml-1">→</span>
                    </Link>
                  )}
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
