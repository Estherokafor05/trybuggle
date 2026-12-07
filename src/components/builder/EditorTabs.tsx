"use client";
// The tabs of a two-tab lesson in the builder: Watch and listen, Read and
// explore, Knowledge check. Opens the tab the page's link points into (e.g.
// a block just added), or the one used last for this lesson.
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type Tab = { id: string; label: string; detail: string; node: ReactNode };

export function EditorTabs({ lesson, tabs }: { lesson: string; tabs: Tab[] }) {
  const [current, setCurrent] = useState(tabs[0].id);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const key = `buggle-builder-tab:${lesson}`;

  useEffect(() => {
    const pick = () => {
      const hash = decodeURIComponent(location.hash.slice(1));
      const fromHash = hash.startsWith("tab-") ? hash.slice(4) : hash ? document.getElementById(hash)?.closest<HTMLElement>("[data-tab]")?.dataset.tab : undefined;
      let saved: string | null = null;
      try {
        saved = sessionStorage.getItem(key);
      } catch {}
      const want = [fromHash, saved].find((t) => t && tabs.some((x) => x.id === t));
      if (want) setCurrent(want);
      if (hash && fromHash) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
    };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // The live preview shows the tab being edited.
  useEffect(() => {
    if (current === "watch" || current === "explore") window.dispatchEvent(new CustomEvent("buggle-builder-tab", { detail: current }));
  }, [current]);

  const open = (id: string) => {
    setCurrent(id);
    try {
      sessionStorage.setItem(key, id);
    } catch {}
  };
  const keys = (e: KeyboardEvent, i: number) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const to = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : by ? (i + by + tabs.length) % tabs.length : -1;
    if (to < 0) return;
    e.preventDefault();
    open(tabs[to].id);
    buttons.current[to]?.focus();
  };

  return (
    <div className="grid gap-4">
      <div role="tablist" aria-label="Parts of the lesson" className="grid gap-2 rounded-3xl border border-line bg-white p-2 sm:grid-cols-3">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-button-${t.id}`}
            aria-selected={current === t.id}
            aria-controls={`tab-panel-${t.id}`}
            tabIndex={current === t.id ? 0 : -1}
            onClick={() => open(t.id)}
            onKeyDown={(e) => keys(e, i)}
            className={`min-h-14 rounded-[1.25rem] px-3 py-2 text-left ${current === t.id ? "bg-navy text-white" : "hover:bg-lavender"}`}
          >
            <span className="block font-semibold">{t.label}</span>
            <span className={`block text-sm ${current === t.id ? "text-white/80" : "text-muted"}`}>{t.detail}</span>
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`tab-panel-${t.id}`} data-tab={t.id} aria-labelledby={`tab-button-${t.id}`} hidden={current !== t.id} className="grid gap-3">
          {t.node}
        </div>
      ))}
    </div>
  );
}
