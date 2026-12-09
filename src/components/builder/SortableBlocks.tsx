"use client";
// The lesson's blocks, in order, with drag and drop to rearrange them. Drag a
// block by its handle; a line shows where it will go. Keyboard and touch users
// use each block's ↑ and ↓ buttons instead.
import { startTransition, useActionState, useRef, useState, type ReactNode } from "react";
import { builderAction, type BuilderState } from "@/app/actions/builder";

type Item = { id: string; label: string; node: ReactNode };

export function SortableBlocks({ fields, items }: { fields: Record<string, string>; items: Item[] }) {
  // The order after a drag, until the server's refreshed list arrives.
  const [local, setLocal] = useState<{ key: string; order: string[] } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const source = useRef<string | null>(null);
  const [over, setOver] = useState<{ id: string; after: boolean } | null>(null);
  const [state, dispatch, pending] = useActionState<BuilderState, FormData>(builderAction, {});
  const key = items.map((i) => i.id).join();
  const order = local && local.key === key ? local.order : items.map((i) => i.id);

  const byId = new Map(items.map((i) => [i.id, i]));
  const drop = (target: string, after: boolean) => {
    const moving = source.current;
    if (!moving || moving === target) return;
    const next = order.filter((id) => id !== moving);
    const at = next.indexOf(target) + (after ? 1 : 0);
    next.splice(at, 0, moving);
    setLocal({ key, order: next });
    const data = new FormData();
    for (const [k, v] of Object.entries(fields)) data.set(k, v);
    data.set("op", "block.reorder");
    data.set("order", next.join(","));
    startTransition(() => dispatch(data));
  };

  return (
    <>
      <p aria-live="polite" className="min-h-5 text-sm text-muted">
        {state.error ? "" : pending ? "Saving the new order…" : state.saved ? "New order saved." : ""}
      </p>
      {state.error && (
        <p role="alert" className="rounded-2xl bg-peach p-3 text-sm text-ink">
          {state.error}
        </p>
      )}
      <ol className="grid gap-0">
        {order.map((id) => {
          const item = byId.get(id);
          if (!item) return null;
          const line = over?.id === id ? (over.after ? "after:block" : "before:block") : "";
          return (
            <li
              key={id}
              id={`block-${id}`}
              aria-label={item.label}
              onDragEnd={() => {
                source.current = null;
                setDragging(null);
                setOver(null);
              }}
              onDragOver={(e) => {
                if (!source.current || source.current === id) return;
                e.preventDefault();
                const box = e.currentTarget.getBoundingClientRect();
                setOver({ id, after: e.clientY > box.top + box.height / 2 });
              }}
              onDrop={(e) => {
                e.preventDefault();
                const box = e.currentTarget.getBoundingClientRect();
                drop(id, e.clientY > box.top + box.height / 2);
                source.current = null;
                setDragging(null);
                setOver(null);
              }}
              className={`relative scroll-mt-24 py-1.5 before:absolute before:inset-x-0 before:-top-0.5 before:hidden before:h-1 before:rounded-full before:bg-brand after:absolute after:inset-x-0 after:-bottom-0.5 after:hidden after:h-1 after:rounded-full after:bg-brand ${line} ${dragging === id ? "opacity-50" : ""}`}
            >
              <div className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  title="Drag to move"
                  draggable
                  onDragStart={(e) => {
                    source.current = id;
                    setDragging(id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", id);
                    const card = e.currentTarget.closest("li");
                    if (card) e.dataTransfer.setDragImage(card, 24, 24);
                  }}
                  className="mt-4 hidden min-h-11 w-8 shrink-0 cursor-grab select-none items-center justify-center rounded-xl text-xl text-muted hover:bg-lavender active:cursor-grabbing md:flex"
                >
                  ⠿
                </span>
                <div className="min-w-0 flex-1">{item.node}</div>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
