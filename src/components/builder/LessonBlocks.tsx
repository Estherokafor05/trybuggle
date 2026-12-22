// Shows a builder lesson's blocks to learners (and in the builder's preview).
// Everything is plain text: nothing typed in the builder is treated as HTML.
// "Lesson part" blocks split the lesson into sections (Watch, Learn, Try it…),
// listed at the top so learners can see the shape of the lesson.
import { pointsOf } from "@/lib/builder-blocks";
import { LessonAudio, LessonVideo } from "./MediaPlayers";
import { NarratedStory, QuickQuestion, SortIt, YourChoice, type Scene } from "./InteractiveBlocks";
import { AiReply, CodeBlock, ExplorePicture, PutInOrder, SpotMistakes, TerminalBlock } from "./MoreBlocks";
import { TwoWays, type Step } from "./TwoWays";

const mediaUrl = (id: string) => `/api/course-media/${id}`;

type Block = { id: string; type: string; data: Record<string, string>; route?: string | null };
type Level = 2 | 3;

const paragraphs = (body = "") =>
  body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
const listOf = (text = "") =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
/** "Word: meaning" → ["Word", "meaning"]. */
const pair = (line: string) => {
  const i = line.indexOf(":");
  return [line.slice(0, i).trim(), line.slice(i + 1).trim()] as const;
};
const optionsOf = (d: Record<string, string>) =>
  Array.from({ length: 6 }, (_, i) => ({ n: String(i + 1), text: d[`option${i + 1}`], response: d[`response${i + 1}`] ?? "" })).filter((o) => o.text);

const kicker = "text-xs font-semibold uppercase tracking-[0.1em] text-navy";

export function LessonBlocks({ blocks, idPrefix = "" }: { blocks: Block[]; idPrefix?: string }) {
  const shown = blocks.filter(filled);
  if (!shown.length) return <p className="text-muted">This lesson has nothing in it yet.</p>;
  // Group blocks under the part they follow.
  const groups: { part: Block | null; blocks: Block[] }[] = [{ part: null, blocks: [] }];
  for (const b of shown) {
    if (b.type === "part") groups.push({ part: b, blocks: [] });
    else groups[groups.length - 1].blocks.push(b);
  }
  const parts = groups.filter((g) => g.part);
  const partId = (b: Block) => `${idPrefix}part-${b.id}`;
  return (
    <div className="grid gap-8">
      {parts.length >= 2 && (
        <nav aria-label="In this lesson" className="rounded-3xl border border-line bg-white p-4 sm:p-5">
          <p className={kicker}>In this lesson</p>
          <ol className="mt-3 flex flex-wrap gap-2">
            {parts.map((g, i) => (
              <li key={g.part!.id}>
                <a
                  href={`#${partId(g.part!)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-canvas px-4 text-sm font-semibold text-ink ring-1 ring-line/80 hover:bg-lavender"
                >
                  <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-navy text-xs text-white">
                    {i + 1}
                  </span>
                  {g.part!.data.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {groups.map((g, gi) =>
        g.part ? (
          <section key={g.part.id} id={partId(g.part)} aria-labelledby={`${partId(g.part)}-title`} className="grid scroll-mt-24 gap-6">
            <header className="border-t-2 border-navy/15 pt-6">
              <p className={kicker}>
                Part {parts.indexOf(g) + 1} of {parts.length}
              </p>
              <h2 id={`${partId(g.part)}-title`} className="mt-1 text-[clamp(1.5rem,3.5vw,2rem)] font-bold">
                {g.part.data.title}
              </h2>
              {g.part.data.intro && <p className="mt-2 max-w-[70ch] whitespace-pre-line leading-relaxed text-ink">{g.part.data.intro}</p>}
            </header>
            {g.blocks.map((b) => (
              <BlockView key={b.id} block={b} level={3} />
            ))}
          </section>
        ) : g.blocks.length ? (
          <div key={`intro-${gi}`} className="grid gap-6">
            {g.blocks.map((b) => (
              <BlockView key={b.id} block={b} level={parts.length ? 3 : 2} />
            ))}
          </div>
        ) : null,
      )}
    </div>
  );
}

/** Blocks the builder added but never filled in are left out. */
function filled(b: Block) {
  const d = b.data ?? {};
  switch (b.type) {
    case "text":
      return Boolean(d.body || d.heading);
    case "image":
      return Boolean(d.mediaId);
    case "video":
      return Boolean(d.source === "upload" ? d.mediaId : d.embed);
    case "audio":
      return Boolean(d.mediaId);
    case "story_film":
      return scenesOf(d).length > 0;
    case "sort":
      return Boolean(d.itemsA && d.itemsB);
    case "download":
      return Boolean(d.url);
    case "reflection":
      return Boolean(d.prompt);
    case "part":
      return Boolean(d.title);
    case "explain":
      return Boolean(d.idea);
    case "steps":
      return Boolean(d.steps);
    case "compare":
      return Boolean(d.left && d.right);
    case "glossary":
      return Boolean(d.terms);
    case "chat":
      return Boolean(d.lines);
    case "question":
      return Boolean(d.prompt && d.option1 && d.option2 && d.correct);
    case "choice":
      return Boolean(d.prompt && d.option1 && d.option2);
    case "ai_reply":
      return Boolean(d.prompt && d.reply);
    case "order":
      return listOf(d.items).length >= 2;
    case "spot":
      return Boolean(d.text && d.prompt);
    case "hotspots":
      return Boolean(d.mediaId && pointsOf(d.points).length);
    case "code":
      return Boolean(d.code);
    case "terminal":
      return Boolean(d.commands);
  }
  return false;
}

function scenesOf(d: Record<string, string>): Scene[] {
  try {
    const list = JSON.parse(d.scenes ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function Transcript({ text, what }: { text?: string; what: string }) {
  if (!text) return null;
  return (
    <details className="mt-2 rounded-2xl bg-canvas px-4 py-2">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-navy">Read the {what} transcript</summary>
      {paragraphs(text).map((p, i) => (
        <p key={i} className="mt-2 whitespace-pre-line leading-relaxed text-ink">
          {p}
        </p>
      ))}
    </details>
  );
}

/** Names that mean an AI tool in a conversation block. */
const isAi = (name: string) => /\b(ai|bot|chatbot|assistant|gpt|chatgpt|copilot|gemini|claude|buggle)\b/i.test(name);

function BlockView({ block, level }: { block: Block; level: Level }) {
  const d = block.data;
  const H = level === 2 ? "h2" : "h3";
  const heading = level === 2 ? "text-2xl font-bold" : "text-xl font-bold";
  switch (block.type) {
    case "text":
      if (d.tone)
        return (
          <aside className={`rounded-3xl p-5 sm:p-6 ${d.tone === "warning" ? "bg-peach" : "bg-mint"}`}>
            <p className={kicker}>{d.tone === "warning" ? "Watch out" : "Tip"}</p>
            {paragraphs(d.body).map((p, i) => (
              <p key={i} className="mt-2 whitespace-pre-line leading-relaxed text-ink">
                {p}
              </p>
            ))}
          </aside>
        );
      return (
        <section>
          {d.heading && <H className={heading}>{d.heading}</H>}
          {paragraphs(d.body).map((p, i) => (
            <p key={i} className="mt-3 max-w-[70ch] whitespace-pre-line text-lg leading-relaxed text-ink">
              {p}
            </p>
          ))}
        </section>
      );
    case "explain":
      return (
        <section className="rounded-3xl border border-line bg-white p-5 sm:p-7">
          <p className={kicker}>Key idea</p>
          <H className="mt-2 text-[clamp(1.25rem,3vw,1.6rem)] font-bold leading-snug">{d.idea}</H>
          {paragraphs(d.body).map((p, i) => (
            <p key={i} className="mt-3 max-w-[70ch] whitespace-pre-line text-lg leading-relaxed text-ink">
              {p}
            </p>
          ))}
          {d.plain && (
            <p className="mt-4 rounded-2xl bg-lavender p-4 leading-relaxed text-ink">
              <span className="font-bold">In other words: </span>
              {d.plain}
            </p>
          )}
          {d.example && (
            <div className="mt-4 rounded-2xl bg-mint p-4">
              <p className="font-bold text-navy">For example</p>
              {paragraphs(d.example).map((p, i) => (
                <p key={i} className="mt-1 whitespace-pre-line leading-relaxed text-ink">
                  {p}
                </p>
              ))}
            </div>
          )}
        </section>
      );
    case "steps":
      return (
        <section>
          {d.title && <H className={heading}>{d.title}</H>}
          <ol className="mt-3 grid gap-3">
            {listOf(d.steps).map((step, i) => (
              <li key={i} className="flex gap-4 rounded-2xl border border-line bg-white p-4">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-navy font-bold text-white">
                  {i + 1}
                </span>
                <span className="self-center leading-relaxed text-ink">{step}</span>
              </li>
            ))}
          </ol>
        </section>
      );
    case "compare":
      return (
        <section>
          {d.title && <H className={heading}>{d.title}</H>}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              { label: d.leftLabel, items: d.left, tone: "bg-lavender" },
              { label: d.rightLabel, items: d.right, tone: "bg-peach" },
            ].map((side, i) => (
              <div key={i} className={`rounded-3xl p-5 ${side.tone}`}>
                <p className="text-lg font-bold text-navy">{side.label}</p>
                <ul className="mt-2 grid gap-2">
                  {listOf(side.items).map((item, j) => (
                    <li key={j} className="flex gap-2 leading-relaxed text-ink">
                      <span aria-hidden="true">•</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      );
    case "glossary":
      return (
        <section className="rounded-3xl bg-canvas p-5 sm:p-6">
          <H className={heading}>{d.title || "Key words"}</H>
          <dl className="mt-3 grid gap-3">
            {listOf(d.terms).map((line, i) => {
              const [term, meaning] = pair(line);
              return (
                <div key={i} className="rounded-2xl bg-white p-4">
                  <dt className="font-bold text-navy">{term}</dt>
                  <dd className="mt-1 leading-relaxed text-ink">{meaning}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      );
    case "chat":
      return (
        <figure className="rounded-3xl bg-canvas p-4 sm:p-6">
          {d.title && <figcaption className="mb-3 font-bold text-navy">{d.title}</figcaption>}
          <ol className="grid gap-3">
            {listOf(d.lines).map((line, i) => {
              const [name, message] = pair(line);
              const ai = isAi(name);
              return (
                <li key={i} className={`flex ${ai ? "justify-start" : "justify-end"}`}>
                  <div className={`max-w-[85%] rounded-3xl px-4 py-3 ${ai ? "rounded-bl-md border border-line bg-white" : "rounded-br-md bg-lavender"}`}>
                    <p className="text-xs font-semibold text-muted">{name}</p>
                    <p className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{message}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </figure>
      );
    case "question":
      return <QuickQuestion id={block.id} prompt={d.prompt} options={optionsOf(d).map((o) => ({ n: o.n, text: o.text }))} correct={d.correct} explanation={d.explanation ?? ""} />;
    case "choice":
      return <YourChoice id={block.id} prompt={d.prompt} options={optionsOf(d)} />;
    case "image":
      return (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/course-media/${d.mediaId}`} alt={d.alt} loading="lazy" className="h-auto w-full rounded-3xl border border-line bg-white object-contain" />
          {d.caption && <figcaption className="mt-2 text-sm text-muted">{d.caption}</figcaption>}
        </figure>
      );
    case "story_film":
      return <NarratedStory id={block.id} title={d.title ?? ""} intro={d.intro ?? ""} scenes={scenesOf(d)} />;
    case "audio":
      return (
        <section className="rounded-3xl border border-line bg-white p-5 sm:p-6">
          <p className={kicker}>Listen</p>
          {d.title && <H className="mt-1 text-xl font-bold">{d.title}</H>}
          <LessonAudio preload="metadata" src={mediaUrl(d.mediaId)} className="mt-3 w-full" aria-label={d.title || "Recording"} />
          <Transcript text={d.transcript} what="recording" />
        </section>
      );
    case "sort":
      return (
        <SortIt id={block.id} prompt={d.prompt} groupA={d.groupA} groupB={d.groupB} itemsA={listOf(d.itemsA)} itemsB={listOf(d.itemsB)} explanation={d.explanation ?? ""} />
      );
    case "video":
      if (d.source === "upload")
        return (
          <figure>
            <LessonVideo preload="metadata" src={mediaUrl(d.mediaId)} aria-label={d.title || "Video"} className="aspect-video w-full rounded-3xl border border-line bg-deep-bg" />
            {d.caption && <figcaption className="mt-2 text-sm text-muted">{d.caption}</figcaption>}
            <Transcript text={d.transcript} what="video" />
          </figure>
        );
      return (
        <figure>
          <div className="aspect-video overflow-hidden rounded-3xl border border-line bg-deep-bg">
            <iframe
              src={d.embed}
              title={d.title || "Video"}
              loading="lazy"
              allow="encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              className="size-full"
            />
          </div>
          {d.caption && <figcaption className="mt-2 text-sm text-muted">{d.caption}</figcaption>}
          <Transcript text={d.transcript} what="video" />
        </figure>
      );
    case "download":
      return (
        <p>
          <a
            href={d.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 font-semibold text-navy hover:bg-lavender"
          >
            {d.label} <span aria-hidden="true">↗</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </p>
      );
    case "ai_reply":
      return <AiReply id={block.id} tool={d.tool || "AI tool"} asker={d.asker || "You"} prompt={d.prompt} reply={d.reply} note={d.note ?? ""} />;
    case "order":
      return <PutInOrder id={block.id} prompt={d.prompt} items={listOf(d.items)} explanation={d.explanation ?? ""} />;
    case "spot":
      return <SpotMistakes id={block.id} prompt={d.prompt} text={d.text} explanation={d.explanation ?? ""} />;
    case "code":
      return <CodeBlock id={block.id} title={d.title ?? ""} language={d.language ?? ""} code={d.code} caption={d.caption ?? ""} />;
    case "terminal":
      return <TerminalBlock id={block.id} title={d.title ?? ""} commands={d.commands} output={d.output ?? ""} caption={d.caption ?? ""} />;
    case "hotspots":
      return <ExplorePicture id={block.id} src={mediaUrl(d.mediaId)} alt={d.alt} title={d.title ?? ""} points={pointsOf(d.points)} />;
    case "reflection":
      return (
        <aside className="rounded-3xl bg-lavender p-5 sm:p-6">
          <p className={kicker}>Think about it</p>
          <p className="mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed">{d.prompt}</p>
          <p className="mt-2 text-sm text-ink">Take a minute with this before you move on. There&apos;s no wrong answer.</p>
        </aside>
      );
  }
  return null;
}

// ---------------------------------------------------------------------------
// Two ways to learn

const WATCH_NAMES: Record<string, string> = { story_film: "Narrated story", video: "Video", audio: "Audio", image: "Pictures" };

/** What Watch and listen holds, for its button: "Narrated story · 6 scenes", "Video and audio". */
function watchDetail(blocks: Block[]) {
  const media = blocks.filter((b) => WATCH_NAMES[b.type]);
  if (media.length === 1 && media[0].type === "story_film") {
    const n = scenesOf(media[0].data).length;
    return `Narrated story · ${n} ${n === 1 ? "scene" : "scenes"}`;
  }
  const names = [...new Set(media.map((b) => WATCH_NAMES[b.type]))];
  if (!names.length) return `${blocks.length} ${blocks.length === 1 ? "part" : "parts"}`;
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)!.toLowerCase()}`;
}

/**
 * A lesson's content for learners: everything on one page, or two ways to
 * learn (Watch and listen; Read and explore, one step at a time). In Read and
 * explore, each "Lesson part" block starts a step.
 */
export function LessonContent({
  blocks,
  layout,
  place = "",
  idPrefix = "",
  next,
  heading,
}: {
  blocks: Block[];
  layout: "one" | "two";
  /** Where to remember the learner's place, e.g. the lesson's id. */
  place?: string;
  idPrefix?: string;
  next: { href: string; label: string };
  heading?: "h2" | "h3";
}) {
  if (layout !== "two") return <LessonBlocks blocks={blocks} idPrefix={idPrefix} />;
  const shown = blocks.filter(filled);
  const watchBlocks = shown.filter((b) => b.route === "watch");
  const steps: Step[] = [];
  let current: { id: string; title: string; intro: string; blocks: Block[] } | null = null;
  for (const b of shown.filter((b) => b.route !== "watch")) {
    if (b.type === "part") {
      if (current) steps.push(toStep(current));
      current = { id: b.id, title: b.data.title, intro: b.data.intro ?? "", blocks: [] };
    } else {
      current ??= { id: `${b.id}-start`, title: "Getting started", intro: "", blocks: [] };
      current.blocks.push(b);
    }
  }
  if (current) steps.push(toStep(current));
  return (
    <TwoWays
      place={place}
      idPrefix={idPrefix}
      heading={heading}
      watch={watchBlocks.length ? <LessonBlocks blocks={watchBlocks} idPrefix={`${idPrefix}watch-`} /> : null}
      watchDetail={watchDetail(watchBlocks)}
      steps={steps}
      next={next}
    />
  );
}

function toStep(s: { id: string; title: string; intro: string; blocks: Block[] }): Step {
  return {
    id: s.id,
    title: s.title,
    intro: s.intro,
    node: s.blocks.length ? (
      <div className="grid gap-6">
        {s.blocks.map((b) => (
          <BlockView key={b.id} block={b} level={3} />
        ))}
      </div>
    ) : null,
  };
}
