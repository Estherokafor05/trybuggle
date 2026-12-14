// The lesson builder's pages, shared by the admin area (/admin/builder) and
// organisations (/org/[slug]/courses). Each form says who is building (actor);
// the server checks that again before changing anything.
import Link from "next/link";
import type { ReactNode } from "react";
import { builderAction } from "@/app/actions/builder";
import { QuestionEditor } from "@/components/admin/QuestionEditor";
import { button, card, input, outline } from "@/components/admin/styles";
import { POINTS_COURSES_OPEN } from "@/lib/features";
import {
  BLOCK_GROUPS,
  BLOCK_HINTS,
  BLOCK_KINDS,
  MAX_CODE_LINES,
  MAX_MISTAKES,
  MAX_OPTIONS,
  MAX_ORDER,
  MAX_POINTS,
  MAX_SCENES,
  type BlockKind,
} from "@/server/builder";
import { ComputerOnly } from "@/components/ComputerNotice";
import { ActionForm } from "./ActionForm";
import { EditorTabs } from "./EditorTabs";
import { LessonContent } from "./LessonBlocks";
import { MediaUpload } from "./MediaUpload";
import { SortableBlocks } from "./SortableBlocks";
import { StoryEditor } from "./StoryEditor";
import { PictureEditor } from "./PictureEditor";
import { pointsOf } from "@/lib/builder-blocks";

export const builderNotices: Record<string, string> = {
  "course-created":
    "Course created. Add lessons to its first module, then publish it when it's ready.",
  "course-saved": "Course saved.",
  "course-published": "Course published. Learners can see it now.",
  "course-deleted": "Course deleted.",
  "course-type-saved": "Course type saved.",
  "module-added": "Module added.",
  "module-saved": "Module saved.",
  "module-deleted": "Module deleted.",
  "lesson-added": "Lesson added. Now add blocks to it.",
  "lesson-saved": "Lesson saved.",
  "lesson-deleted": "Lesson deleted.",
  "block-added": "Block added. Fill it in and save it.",
  "block-saved": "Block saved.",
  "block-deleted": "Block removed.",
  "block-duplicated": "Block copied. The copy is just below the original.",
  "template-added":
    "Parts added: Watch, Learn, Try it and Reflect. Add blocks to each one.",
  "steps-added":
    "Four steps added to Read and explore. Rename them and add blocks to each one.",
  "block-to-watch": "Block moved to Watch and listen.",
  "block-to-explore": "Block moved to Read and explore.",
  "check-saved": "Knowledge check saved.",
  "check-removed": "Knowledge check removed.",
};

export function BuilderNotice({ notice }: { notice?: string }) {
  const text = notice ? builderNotices[notice] : null;
  if (!text) return null;
  return (
    <p
      role="status"
      className="mb-6 rounded-2xl bg-mint p-4 text-sm leading-relaxed text-ink"
    >
      {text}
    </p>
  );
}

const label = "grid gap-1 text-sm font-semibold";
const small =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-3 text-sm font-semibold text-navy hover:bg-lavender";
const pill = (published: boolean) =>
  `rounded-full px-2.5 py-1 text-xs font-semibold ${published ? "bg-mint text-navy" : "bg-lavender text-navy"}`;

// ---------------------------------------------------------------------------
// Course list

type CourseRow = {
  id: string;
  title: string;
  status: string;
  modules: number;
  lessons: number;
};

export function CourseListView({
  actor,
  base,
  courses,
  intro,
}: {
  actor: string;
  base: string;
  courses: CourseRow[];
  intro?: ReactNode;
}) {
  return (
    <div className="grid gap-6">
      {intro}
      <section aria-labelledby="new-course" className={card}>
        <h2 id="new-course" className="text-lg font-bold">
          Start a new course
        </h2>
        <ActionForm
          fields={{ actor, op: "course.create" }}
          className="mt-3 flex flex-wrap items-end gap-3"
        >
          <label className={`${label} min-w-0 flex-1`}>
            Course title
            <input
              name="title"
              required
              minLength={3}
              maxLength={200}
              className={input}
            />
          </label>
          <button type="submit" className={button}>
            Create course
          </button>
        </ActionForm>
      </section>
      <section aria-labelledby="your-courses">
        <h2 id="your-courses" className="text-lg font-bold">
          Courses
        </h2>
        {courses.length ? (
          <ul className="mt-3 grid gap-3">
            {courses.map((c) => (
              <li
                key={c.id}
                className={`${card} flex flex-wrap items-center justify-between gap-3`}
              >
                <div className="min-w-0">
                  <Link
                    href={`${base}/${c.id}`}
                    className="break-words text-lg font-bold underline-offset-4 hover:underline"
                  >
                    {c.title}
                  </Link>
                  <p className="mt-1 text-sm text-muted">
                    {c.modules} {c.modules === 1 ? "module" : "modules"} ·{" "}
                    {c.lessons} {c.lessons === 1 ? "lesson" : "lessons"}
                  </p>
                </div>
                <span className={pill(c.status === "published")}>
                  {c.status === "published" ? "Published" : "Draft"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-muted">
            No courses yet. Give your first one a title above.
          </p>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// One course: details, modules and lessons

type Outline = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  status: string;
  kind: "short" | "deep_dive";
  isFoundation: boolean;
  freeChapters: number;
  position: number;
  pointsToOpen: number | null;
  sections: {
    id: string;
    title: string;
    items: {
      id: string;
      title: string;
      minutes: number;
      blocks: number;
      questions: number;
    }[];
  }[];
};

function Move({
  fields,
  what,
}: {
  fields: Record<string, string>;
  what: string;
}) {
  return (
    <div className="flex gap-1">
      <ActionForm fields={{ ...fields, direction: "up" }}>
        <button type="submit" className={small} aria-label={`Move ${what} up`}>
          ↑
        </button>
      </ActionForm>
      <ActionForm fields={{ ...fields, direction: "down" }}>
        <button
          type="submit"
          className={small}
          aria-label={`Move ${what} down`}
        >
          ↓
        </button>
      </ActionForm>
    </div>
  );
}

function Confirmed({
  summary,
  fields,
  children,
  action,
}: {
  summary: string;
  fields: Record<string, string>;
  children: ReactNode;
  action: string;
}) {
  return (
    <details className="rounded-2xl border border-line bg-white p-4">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-navy">
        {summary}
      </summary>
      <ActionForm fields={fields} className="mt-2 grid gap-3">
        <p className="text-sm leading-relaxed text-ink">{children}</p>
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            name="confirm"
            className="size-5 accent-brand"
          />{" "}
          Yes, I&apos;m sure
        </label>
        <button type="submit" className={`${outline} justify-self-start`}>
          {action}
        </button>
      </ActionForm>
    </details>
  );
}

/** Deep Dive courses have chapters and units; other courses have modules and lessons. */
export const wordsFor = (kind: "short" | "deep_dive") =>
  kind === "deep_dive"
    ? { section: "Chapter", item: "Unit", sections: "Chapters and units" }
    : { section: "Module", item: "Lesson", sections: "Modules and lessons" };

export function CourseEditorView({
  actor,
  base,
  course,
}: {
  actor: string;
  base: string;
  course: Outline;
}) {
  const c = { actor, course: course.id };
  const published = course.status === "published";
  const w = wordsFor(course.kind);
  return (
    <ComputerOnly
      what="The course builder"
      back={{ href: base, label: "Back to all courses" }}
    >
      <div className="grid gap-6">
        <p>
          <Link
            href={base}
            className="inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline"
          >
            ← All courses
          </Link>
        </p>
        <section aria-labelledby="course-details" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="course-details" className="text-lg font-bold">
              Course details
            </h2>
            <span className={pill(published)}>
              {published ? "Published" : "Draft"}
            </span>
          </div>
          <ActionForm
            fields={{ ...c, op: "course.save" }}
            className="mt-4 grid gap-4"
          >
            <label className={label}>
              Course title
              <input
                name="title"
                required
                minLength={3}
                maxLength={200}
                defaultValue={course.title}
                className={input}
              />
            </label>
            <label className={label}>
              What learners will get from it
              <textarea
                name="summary"
                rows={3}
                maxLength={600}
                defaultValue={course.summary}
                className={input}
              />
            </label>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold">Who can see it</legend>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="status"
                  value="draft"
                  defaultChecked={!published}
                  className="size-5 accent-brand"
                />
                Draft: only course builders can see it
              </label>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="status"
                  value="published"
                  defaultChecked={published}
                  className="size-5 accent-brand"
                />
                Published: learners can see it
              </label>
            </fieldset>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className={button}>
                Save course
              </button>
              {published && (
                <Link href={`/learn/${course.slug}`} className={outline}>
                  Open as a learner
                </Link>
              )}
            </div>
          </ActionForm>
        </section>

        {actor === "admin" && (
          <section aria-labelledby="type-title" className={card}>
            <h2 id="type-title" className="text-lg font-bold">
              Course type
            </h2>
            <p className="mt-1 text-sm text-muted">
              Deep Dive courses are paid, have chapters and units, and give a
              certificate. &quot;What is AI&quot; is the one every other Deep
              Dive course needs first.
            </p>
            <ActionForm
              fields={{ ...c, op: "course.type" }}
              className="mt-4 grid gap-4"
            >
              <fieldset className="grid gap-2">
                <legend className="text-sm font-semibold">Type</legend>
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="kind"
                    value="short"
                    defaultChecked={course.kind === "short"}
                    className="size-5 accent-brand"
                  />
                  Short course: free for everyone
                </label>
                <label className="flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="kind"
                    value="deep_dive"
                    defaultChecked={course.kind === "deep_dive"}
                    className="size-5 accent-brand"
                  />
                  Deep Dive course: paid, with a certificate
                </label>
              </fieldset>
              <label className="flex min-h-11 items-start gap-2">
                <input
                  type="checkbox"
                  name="foundation"
                  defaultChecked={course.isFoundation}
                  className="mt-1 size-5 accent-brand"
                />
                <span>
                  <span className="font-semibold">
                    This is &quot;What is AI&quot;
                  </span>
                  <span className="block text-sm text-muted">
                    Anyone can start it, with or without the Essentials, and
                    every other Deep Dive course opens after it. Only one
                    course can be this.
                  </span>
                </span>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={label}>
                  Free chapters
                  <input
                    name="freeChapters"
                    type="number"
                    min={0}
                    max={20}
                    defaultValue={course.freeChapters}
                    className={input}
                  />
                </label>
                <label className={label}>
                  Order in the Deep Dive list
                  <input
                    name="position"
                    type="number"
                    min={1}
                    max={999}
                    defaultValue={course.position}
                    className={input}
                  />
                </label>
                {POINTS_COURSES_OPEN && (
                  <label className={`${label} sm:col-span-2`}>
                    Points to open
                    <span className="text-sm font-normal text-muted">
                      Learners can open this course for good with this many points. Leave it empty if points can&apos;t open it.
                    </span>
                    <input
                      name="pointsToOpen"
                      type="number"
                      min={1}
                      max={1000000}
                      step={1}
                      defaultValue={course.pointsToOpen ?? ""}
                      placeholder="Not with points"
                      className={`${input} sm:max-w-[14rem]`}
                    />
                  </label>
                )}
              </div>
              <button type="submit" className={`${outline} justify-self-start`}>
                Save course type
              </button>
            </ActionForm>
          </section>
        )}

        <section aria-labelledby="modules-title" className="grid gap-4">
          <h2 id="modules-title" className="text-lg font-bold">
            {w.sections}
          </h2>
          <p className="-mt-2 text-sm text-muted">
            Learners take the {w.item.toLowerCase()}s in this order, one at a
            time.
          </p>
          {course.sections.map((s, si) => (
            <article
              key={s.id}
              id={`module-${s.id}`}
              aria-label={`${w.section} ${si + 1}: ${s.title}`}
              className={`${card} grid gap-4`}
            >
              <div className="flex flex-wrap items-end gap-3">
                <ActionForm
                  fields={{ ...c, op: "section.rename", section: s.id }}
                  className="flex min-w-0 flex-1 flex-wrap items-end gap-3"
                >
                  <label className={`${label} min-w-0 flex-1`}>
                    {w.section} {si + 1} title
                    <input
                      name="title"
                      required
                      maxLength={200}
                      defaultValue={s.title}
                      className={input}
                    />
                  </label>
                  <button type="submit" className={outline}>
                    Save
                  </button>
                </ActionForm>
                <Move
                  fields={{ ...c, op: "section.move", section: s.id }}
                  what={`${w.section.toLowerCase()} ${si + 1}`}
                />
              </div>
              {s.items.length ? (
                <ol className="grid gap-2">
                  {s.items.map((i, ii) => (
                    <li
                      key={i.id}
                      id={`lesson-${i.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas p-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`${base}/${course.id}/lessons/${i.id}`}
                          className="break-words font-semibold underline-offset-4 hover:underline"
                        >
                          {ii + 1}. {i.title}
                        </Link>
                        <p className="text-sm text-muted">
                          {i.blocks} {i.blocks === 1 ? "block" : "blocks"} ·{" "}
                          {i.questions
                            ? `check with ${i.questions} ${i.questions === 1 ? "question" : "questions"}`
                            : "no check"}
                          {i.minutes ? ` · ${i.minutes} min` : ""}
                        </p>
                      </div>
                      <Move
                        fields={{ ...c, op: "item.move", item: i.id }}
                        what={`${w.item.toLowerCase()} ${i.title}`}
                      />
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted">
                  No {w.item.toLowerCase()}s in this {w.section.toLowerCase()}{" "}
                  yet.
                </p>
              )}
              <ActionForm
                fields={{ ...c, op: "item.add", section: s.id }}
                className="flex flex-wrap items-end gap-3"
              >
                <label className={`${label} min-w-0 flex-1`}>
                  New {w.item.toLowerCase()} title
                  <input
                    name="title"
                    required
                    minLength={3}
                    maxLength={200}
                    className={input}
                  />
                </label>
                <button type="submit" className={outline}>
                  + Add {w.item.toLowerCase()}
                </button>
              </ActionForm>
              {course.sections.length > 1 && (
                <Confirmed
                  summary={`Delete this ${w.section.toLowerCase()}`}
                  fields={{ ...c, op: "section.delete", section: s.id }}
                  action={`Delete ${w.section.toLowerCase()}`}
                >
                  This deletes the {w.section.toLowerCase()} and every{" "}
                  {w.item.toLowerCase()} in it, including learners&apos;
                  progress on them.
                </Confirmed>
              )}
            </article>
          ))}
          <ActionForm
            fields={{ ...c, op: "section.add" }}
            className={`${card} flex flex-wrap items-end gap-3`}
          >
            <label className={`${label} min-w-0 flex-1`}>
              New {w.section.toLowerCase()} title
              <input name="title" required maxLength={200} className={input} />
            </label>
            <button type="submit" className={outline}>
              + Add {w.section.toLowerCase()}
            </button>
          </ActionForm>
        </section>

        <Confirmed
          summary="Delete this course"
          fields={{ ...c, op: "course.delete" }}
          action="Delete course"
        >
          This deletes the course, its lessons and images, and learners&apos;
          progress. It can&apos;t be undone.
        </Confirmed>
      </div>
    </ComputerOnly>
  );
}

// ---------------------------------------------------------------------------
// One lesson: details, blocks (with a live preview) and the knowledge check

type Lesson = {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  section: string;
  layout: "one" | "two";
  computerOnly: boolean;
  blocks: {
    id: string;
    kind: BlockKind;
    type: string;
    data: Record<string, string>;
    route: "watch" | "explore" | null;
  }[];
};
type Question = {
  key: string;
  prompt: string;
  options: { id: string; text: string }[];
  correct: string;
  explanation: string;
};
export type Storage = {
  r2On: boolean;
  r2: number;
  limit: number;
  warning: number;
};

const gb = (n: number) => `${(n / 1e9).toFixed(n < 1e8 ? 2 : 1)} GB`;

function StorageNote({ storage, admin }: { storage: Storage; admin: boolean }) {
  if (!storage.r2On)
    return (
      <p className="rounded-2xl bg-canvas p-3 text-sm leading-relaxed text-ink">
        <b>Uploads:</b> files up to 4 MB each (pictures, voice recordings, short
        clips). Bigger videos need video storage switched on; until then, use a
        YouTube or Vimeo link.
      </p>
    );
  if (!admin)
    return (
      <p className="rounded-2xl bg-canvas p-3 text-sm leading-relaxed text-ink">
        <b>Uploads:</b> videos up to 300 MB, audio up to 50 MB and pictures up
        to 10 MB.
      </p>
    );
  const near = storage.r2 >= storage.warning;
  return (
    <p
      className={`rounded-2xl p-3 text-sm leading-relaxed text-ink ${near ? "bg-peach" : "bg-canvas"}`}
    >
      <b>Video storage:</b> {gb(storage.r2)} of {gb(storage.limit)} used.
      {near
        ? " Nearly full: delete videos you no longer use, or raise the limit before uploading more."
        : ""}
    </p>
  );
}

function Palette({
  fields,
  after,
  title,
  route,
}: {
  fields: Record<string, string>;
  after?: string;
  title: string;
  /** In a two-tab lesson: which tab the block goes in. */
  route?: "watch" | "explore";
}) {
  // In a two-tab lesson, steps are added with "Add a step", and Watch and
  // listen offers its own blocks first.
  const groups = route
    ? BLOCK_GROUPS.filter((g) => g.label !== "Structure").sort(
        (a, b) =>
          Number(route === "watch" && b.label === "Watch and listen") -
          Number(route === "watch" && a.label === "Watch and listen"),
      )
    : BLOCK_GROUPS;
  return (
    <ActionForm
      fields={{
        ...fields,
        op: "block.add",
        ...(after ? { after } : {}),
        ...(route ? { route } : {}),
      }}
      label={title}
      className="grid gap-4"
    >
      {groups.map((g) => (
        <fieldset key={g.label} className="grid gap-2">
          <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted">
            {g.label}
          </legend>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {g.kinds.map((k) => (
              <button
                key={k}
                type="submit"
                name="kind"
                value={k}
                className="min-h-11 rounded-2xl border border-line bg-white p-3 text-left hover:border-brand/50 hover:bg-lavender"
              >
                <span className="block font-semibold text-ink">
                  {BLOCK_KINDS[k]}
                </span>
                <span className="block text-xs leading-snug text-muted">
                  {BLOCK_HINTS[k]}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      ))}
    </ActionForm>
  );
}

type LessonBlock = Lesson["blocks"][number];

/** One block in the editor: its fields, and buttons to move, copy and remove it. */
function BlockCard({
  b,
  i,
  f,
  actor,
  courseId,
  partLabel,
  route,
  stepNo,
}: {
  /** In Read and explore, which step a step block starts. */
  stepNo?: number;
  b: LessonBlock;
  i: number;
  f: Record<string, string>;
  actor: string;
  courseId: string;
  /** "Part 2: Learn", or "Step 2: Try it" in Read and explore. */
  partLabel?: string;
  route?: "watch" | "explore";
}) {
  const isPart = b.kind === "part";
  const name = isPart && route === "explore" ? `Step ${stepNo}` : BLOCK_KINDS[b.kind];
  return (
    <article
      className={`${isPart ? "rounded-3xl border-2 border-hero-lavender bg-white p-4 shadow-[0_1px_2px_rgba(23,36,60,0.04)] sm:p-5" : card} grid gap-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="min-w-0 font-bold">
          {i + 1}. {name}
          {partLabel && (
            <span className="font-normal text-muted"> · {partLabel}</span>
          )}
        </h3>
        <div className="flex flex-wrap gap-1">
          <Move
            fields={{ ...f, op: "block.move", block: b.id }}
            what={`block ${i + 1}`}
          />
          <ActionForm fields={{ ...f, op: "block.duplicate", block: b.id }}>
            <button type="submit" className={small}>
              Duplicate<span className="sr-only"> block {i + 1}</span>
            </button>
          </ActionForm>
          {route && !isPart && (
            <ActionForm fields={{ ...f, op: "block.tab", block: b.id }}>
              <button type="submit" className={small}>
                Move to {route === "watch" ? "Read and explore" : "Watch and listen"}
                <span className="sr-only"> (block {i + 1})</span>
              </button>
            </ActionForm>
          )}
          <ActionForm fields={{ ...f, op: "block.delete", block: b.id }}>
            <button type="submit" className={small}>
              Remove<span className="sr-only"> block {i + 1}</span>
            </button>
          </ActionForm>
        </div>
      </div>
      <ActionForm
        fields={{ ...f, op: "block.save", block: b.id }}
        autosave="block.autosave"
        className="grid gap-3"
      >
        <BlockFields
          kind={b.kind}
          data={b.data}
          actor={actor}
          course={courseId}
          step={isPart && route === "explore"}
        />
        <button type="submit" className={`${outline} justify-self-start`}>
          Save block
        </button>
      </ActionForm>
      <details className="group">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-navy">
          + Add a block here
          <span className="sr-only"> (after block {i + 1})</span>
        </summary>
        <div className="mt-2 rounded-2xl bg-canvas p-3">
          <Palette
            fields={f}
            after={b.id}
            route={route}
            title={`Add a block after block ${i + 1}`}
          />
        </div>
      </details>
    </article>
  );
}

/** The blocks of a lesson, or of one tab, ready for drag and drop. */
function blockItems(
  blocks: LessonBlock[],
  props: { f: Record<string, string>; actor: string; courseId: string },
  route?: "watch" | "explore",
) {
  let partNo = 0;
  return blocks.map((b, i) => {
    if (b.kind === "part") partNo++;
    const partLabel =
      b.kind === "part" && b.data.title
        ? route === "explore"
          ? b.data.title
          : `Part ${partNo}: ${b.data.title}`
        : undefined;
    return {
      id: b.id,
      label: `Block ${i + 1}: ${b.kind === "part" && route === "explore" ? "Step" : BLOCK_KINDS[b.kind]}`,
      node: (
        <BlockCard
          b={b}
          i={i}
          {...props}
          partLabel={partLabel}
          route={route}
          stepNo={partNo}
        />
      ),
    };
  });
}

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export function LessonEditorView({
  actor,
  base,
  courseId,
  lesson,
  questions,
  storage,
}: {
  actor: string;
  base: string;
  courseId: string;
  lesson: Lesson;
  questions: Question[];
  storage: Storage;
}) {
  const f = { actor, course: courseId, item: lesson.id };
  const lessonBase = `${base}/${courseId}/lessons/${lesson.id}`;
  const two = lesson.layout === "two";
  const props = { f, actor, courseId };

  const check = (
    <>
      <p className="max-w-[70ch] text-sm leading-relaxed text-muted">
        {two
          ? "Optional. Learners take it after Watch and listen or Read and explore, as Step 2. "
          : "Optional. "}
        With a check, learners must get 70% or more right to finish the
        lesson, and they can ask Buggle why an answer is right or wrong.
        Without one, they press &quot;Mark as done&quot;. Leave the boxes
        empty if this lesson doesn&apos;t need a check.
      </p>
      <QuestionEditor
        id={lesson.id}
        checkKey=""
        questions={questions}
        action={builderAction}
        fields={{ ...f, op: "check.save" }}
      />
      {questions.length > 0 && (
        <Confirmed
          summary="Remove the knowledge check"
          fields={{ ...f, op: "check.remove" }}
          action="Remove check"
        >
          Learners will finish this lesson by pressing &quot;Mark as done&quot;
          instead. Their past results are deleted.
        </Confirmed>
      )}
    </>
  );

  let content: ReactNode;
  if (!two) {
    const items = blockItems(lesson.blocks, props);
    content = (
      <>
        <section id="blocks" aria-labelledby="blocks-title" className="grid gap-3">
          <h2 id="blocks-title" className="text-lg font-bold">
            What&apos;s in the lesson
          </h2>
          <p className="-mt-1 max-w-[70ch] text-sm leading-relaxed text-muted">
            Learners see these blocks from top to bottom. Changes save as you
            type. Drag a block by ⠿ to move it, or use ↑ and ↓. Use &quot;Lesson
            part&quot; blocks to split the lesson into parts like Watch, Learn
            and Try it.
          </p>
          <StorageNote storage={storage} admin={actor === "admin"} />
          {items.length ? (
            <SortableBlocks fields={f} items={items} />
          ) : (
            <div className="rounded-3xl bg-hero-lavender p-5">
              <p className="font-bold">Start with the usual parts?</p>
              <p className="mt-1 text-sm leading-relaxed text-ink">
                Adds four parts: Watch, Learn, Try it and Reflect. Then add
                blocks to each one. You can rename or remove parts later.
              </p>
              <ActionForm fields={{ ...f, op: "lesson.template" }} className="mt-3">
                <button type="submit" className={button}>
                  Add Watch, Learn, Try it and Reflect
                </button>
              </ActionForm>
            </div>
          )}
          <section aria-labelledby="add-block-title" className={card}>
            <h3 id="add-block-title" className="mb-3 font-bold">
              {items.length ? "Add a block at the end" : "Or add your first block"}
            </h3>
            <Palette fields={f} title="Add a block" />
          </section>
        </section>
        <section id="check" aria-labelledby="check-title" className="grid gap-4">
          <h2 id="check-title" className="text-lg font-bold">
            Knowledge check
          </h2>
          {check}
        </section>
      </>
    );
  } else {
    const watch = lesson.blocks.filter((b) => b.route === "watch");
    const explore = lesson.blocks.filter((b) => b.route !== "watch");
    const steps = explore.filter((b) => b.kind === "part").length;
    const loose = explore.findIndex((b) => b.kind === "part");
    const watchItems = blockItems(watch, props, "watch");
    const exploreItems = blockItems(explore, props, "explore");
    content = (
      <section id="blocks" aria-labelledby="blocks-title" className="grid gap-3">
        <h2 id="blocks-title" className="text-lg font-bold">
          What&apos;s in the lesson
        </h2>
        <p className="-mt-1 max-w-[70ch] text-sm leading-relaxed text-muted">
          Two ways to learn the same ideas, like the Essentials lessons.
          Learners choose: <b>Watch and listen</b> (a narrated story, video or
          recording) or <b>Read and explore</b> (short steps, one at a time).
          Then the knowledge check. Leave a tab empty and learners only see the
          other one. Changes save as you type; drag a block by ⠿ to move it.
        </p>
        <StorageNote storage={storage} admin={actor === "admin"} />
        <EditorTabs
          lesson={lesson.id}
          tabs={[
            {
              id: "watch",
              label: "Watch and listen",
              detail: watch.length ? count(watch.length, "block", "blocks") : "Empty: hidden from learners",
              node: (
                <>
                  <p className="max-w-[70ch] text-sm leading-relaxed text-muted">
                    For learners who&apos;d rather watch or listen. Usually one
                    narrated story or video that covers the whole lesson.
                  </p>
                  {watchItems.length ? (
                    <SortableBlocks fields={{ ...f, route: "watch" }} items={watchItems} />
                  ) : (
                    <p className="rounded-3xl bg-hero-lavender p-5 text-sm leading-relaxed text-ink">
                      <b>Nothing here yet.</b> Add a narrated story, a video or
                      a recording below. While this tab is empty, learners only
                      see Read and explore.
                    </p>
                  )}
                  <section aria-labelledby="add-watch-title" className={card}>
                    <h3 id="add-watch-title" className="mb-3 font-bold">
                      Add to Watch and listen
                    </h3>
                    <Palette fields={f} route="watch" title="Add to Watch and listen" />
                  </section>
                </>
              ),
            },
            {
              id: "explore",
              label: "Read and explore",
              detail: steps ? count(steps, "step", "steps") : explore.length ? count(explore.length, "block", "blocks") : "Empty: hidden from learners",
              node: (
                <>
                  <p className="max-w-[70ch] text-sm leading-relaxed text-muted">
                    Learners see one step at a time, with Back and Continue.
                    Each step starts with a <b>Step</b> block; put any blocks
                    under it: explanations, AI replies, Spot the mistakes, Put
                    it in order, Explore a picture and more.
                  </p>
                  {loose > 0 && (
                    <p className="rounded-2xl bg-peach p-3 text-sm leading-relaxed text-ink">
                      The blocks above the first step are shown as a step
                      called &quot;Getting started&quot;.
                    </p>
                  )}
                  {exploreItems.length ? (
                    <SortableBlocks fields={{ ...f, route: "explore" }} items={exploreItems} />
                  ) : (
                    <div className="rounded-3xl bg-hero-lavender p-5">
                      <p className="font-bold">Start with four steps?</p>
                      <p className="mt-1 text-sm leading-relaxed text-ink">
                        Adds: The big idea, See it in action, Try it yourself
                        and Think about it. Rename or remove them later.
                      </p>
                      <ActionForm fields={{ ...f, op: "lesson.template" }} className="mt-3">
                        <button type="submit" className={button}>
                          Add four steps
                        </button>
                      </ActionForm>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <ActionForm fields={{ ...f, op: "block.add", kind: "part", route: "explore" }}>
                      <button type="submit" className={button}>
                        + Add a step
                      </button>
                    </ActionForm>
                  </div>
                  <section aria-labelledby="add-explore-title" className={card}>
                    <h3 id="add-explore-title" className="mb-3 font-bold">
                      Add a block at the end of the last step
                    </h3>
                    <Palette fields={f} route="explore" title="Add to Read and explore" />
                  </section>
                </>
              ),
            },
            {
              id: "check",
              label: "Knowledge check",
              detail: questions.length ? count(questions.length, "question", "questions") : "None: learners mark it done",
              node: (
                <section id="check" aria-label="Knowledge check" className="grid gap-4">
                  {check}
                </section>
              ),
            },
          ]}
        />
      </section>
    );
  }

  return (
    <ComputerOnly
      what="The lesson builder"
      back={{
        href: `${lessonBase}/preview`,
        label: "Preview this lesson instead",
      }}
    >
      <div className="grid gap-6">
        <p className="flex flex-wrap gap-3">
          <Link
            href={`${base}/${courseId}`}
            className="inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline"
          >
            ← Back to the course
          </Link>
          <Link href={`${lessonBase}/preview`} className={outline}>
            Preview this lesson
          </Link>
        </p>
        <div className="grid gap-6 min-[1380px]:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="grid min-w-0 content-start gap-6">
            <section aria-labelledby="lesson-details" className={card}>
              <h2 id="lesson-details" className="text-lg font-bold">
                Lesson details
              </h2>
              <p className="mt-1 text-sm text-muted">In {lesson.section}</p>
              <ActionForm
                fields={{ ...f, op: "item.save" }}
                className="mt-4 grid gap-4"
              >
                <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
                  <label className={label}>
                    Lesson title
                    <input
                      name="title"
                      required
                      minLength={3}
                      maxLength={200}
                      defaultValue={lesson.title}
                      className={input}
                    />
                  </label>
                  <label className={label}>
                    Minutes to complete
                    <input
                      name="minutes"
                      type="number"
                      min={0}
                      max={120}
                      defaultValue={lesson.minutes}
                      className={input}
                    />
                  </label>
                </div>
                <label className={label}>
                  Short summary
                  <textarea
                    name="summary"
                    rows={2}
                    maxLength={600}
                    defaultValue={lesson.summary}
                    className={input}
                  />
                </label>
                <fieldset className="grid gap-2">
                  <legend className="mb-1 text-sm font-semibold">
                    How learners learn
                  </legend>
                  {[
                    {
                      v: "two",
                      t: "Two ways to learn",
                      d: "Watch and listen, or Read and explore step by step, then the knowledge check. Like the Essentials lessons.",
                    },
                    {
                      v: "one",
                      t: "One page",
                      d: "Every block on one page, from top to bottom.",
                    },
                  ].map((o) => (
                    <label
                      key={o.v}
                      className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border border-line p-3 hover:bg-canvas"
                    >
                      <input
                        type="radio"
                        name="layout"
                        value={o.v}
                        defaultChecked={lesson.layout === o.v}
                        className="mt-1 size-5 accent-brand"
                      />
                      <span>
                        <span className="block font-semibold">{o.t}</span>
                        <span className="block text-sm text-muted">{o.d}</span>
                      </span>
                    </label>
                  ))}
                  {!two && lesson.blocks.length > 0 && (
                    <p className="text-sm text-muted">
                      Switching to two ways puts stories, videos and recordings
                      in Watch and listen, and everything else in Read and
                      explore, where each part becomes a step.
                    </p>
                  )}
                </fieldset>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border border-line p-3 hover:bg-canvas">
                  <input
                    type="checkbox"
                    name="computerOnly"
                    defaultChecked={lesson.computerOnly}
                    className="mt-1 size-5 accent-brand"
                  />
                  <span>
                    <span className="block font-semibold">
                      Needs a computer
                    </span>
                    <span className="block text-sm text-muted">
                      For hands-on labs. On phones, learners see a &quot;Move
                      to a computer&quot; message instead of the lesson and its
                      knowledge check.
                    </span>
                  </span>
                </label>
                <button
                  type="submit"
                  className={`${button} justify-self-start`}
                >
                  Save lesson details
                </button>
              </ActionForm>
            </section>

            {content}

            <Confirmed
              summary="Delete this lesson"
              fields={{ ...f, op: "item.delete" }}
              action="Delete lesson"
            >
              This deletes the lesson, its blocks and knowledge check, and
              learners&apos; progress on it.
            </Confirmed>
          </div>

          <aside
            aria-labelledby="live-preview-title"
            className="hidden min-w-0 min-[1380px]:block"
          >
            <div
              tabIndex={0}
              className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-3xl border border-line bg-canvas p-4"
            >
              <p
                id="live-preview-title"
                className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-navy"
              >
                Live preview: what learners see
              </p>
              <LessonContent
                blocks={lesson.blocks}
                layout={lesson.layout}
                idPrefix="preview-"
                heading="h3"
                next={{ href: "#check", label: "Then the knowledge check" }}
              />
            </div>
          </aside>
        </div>
      </div>
    </ComputerOnly>
  );
}

const lineHint = "font-normal text-muted";

function Options({
  kind,
  data,
}: {
  kind: "question" | "choice";
  data: Record<string, string>;
}) {
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-sm font-semibold">
        {kind === "question" ? "Answers" : "Choices"}{" "}
        <span className={lineHint}>
          At least 2, up to {MAX_OPTIONS}. Leave the rest empty.
        </span>
      </legend>
      {Array.from({ length: MAX_OPTIONS }, (_, i) => i + 1).map((n) => (
        <div
          key={n}
          className={`grid gap-2 rounded-2xl bg-canvas p-3 ${kind === "choice" ? "lg:grid-cols-2" : "sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"}`}
        >
          <label className={label}>
            {kind === "question" ? `Answer ${n}` : `Choice ${n}`}
            <input
              name={`option${n}`}
              maxLength={300}
              defaultValue={data[`option${n}`] ?? ""}
              className={input}
            />
          </label>
          {kind === "question" ? (
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input
                type="radio"
                name="correct"
                value={n}
                defaultChecked={data.correct === String(n)}
                className="size-5 accent-brand"
              />
              Answer {n} is the right one
            </label>
          ) : (
            <label className={label}>
              What happens if they choose it
              <textarea
                name={`response${n}`}
                rows={2}
                maxLength={800}
                defaultValue={data[`response${n}`] ?? ""}
                className={input}
              />
            </label>
          )}
        </div>
      ))}
    </fieldset>
  );
}

function BlockFields({
  kind,
  data,
  actor,
  course,
  step = false,
}: {
  kind: BlockKind;
  data: Record<string, string>;
  actor: string;
  course: string;
  /** A "Lesson part" that starts a step of Read and explore. */
  step?: boolean;
}) {
  switch (kind) {
    case "ai_reply":
      return (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              Who is asking{" "}
              <span className={lineHint}>e.g. You, Amaka</span>
              <input
                name="asker"
                maxLength={40}
                defaultValue={data.asker ?? "You"}
                className={input}
              />
            </label>
            <label className={label}>
              AI tool{" "}
              <span className={lineHint}>e.g. AI assistant, ChatGPT</span>
              <input
                name="tool"
                maxLength={40}
                defaultValue={data.tool ?? "AI assistant"}
                className={input}
              />
            </label>
          </div>
          <label className={label}>
            What they ask
            <textarea
              name="prompt"
              rows={2}
              maxLength={1500}
              defaultValue={data.prompt ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            The AI tool&apos;s reply{" "}
            <span className={lineHint}>
              It types itself out for learners, like a real AI tool.
            </span>
            <textarea
              name="reply"
              rows={6}
              maxLength={6000}
              defaultValue={data.reply ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            What to notice (optional){" "}
            <span className={lineHint}>
              Shown under the reply, e.g. what it got right or wrong.
            </span>
            <textarea
              name="note"
              rows={2}
              maxLength={800}
              defaultValue={data.note ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "order":
      return (
        <>
          <label className={label}>
            Instruction{" "}
            <span className={lineHint}>
              e.g. Put the steps of checking a message in order.
            </span>
            <textarea
              name="prompt"
              rows={2}
              maxLength={500}
              defaultValue={data.prompt ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Cards, in the right order{" "}
            <span className={lineHint}>
              One on each line, 3 to {MAX_ORDER}. Learners see them mixed up.
            </span>
            <textarea
              name="items"
              rows={5}
              maxLength={2400}
              defaultValue={data.items ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Explanation (optional){" "}
            <span className={lineHint}>Shown when the order is right.</span>
            <textarea
              name="explanation"
              rows={2}
              maxLength={800}
              defaultValue={data.explanation ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "spot":
      return (
        <>
          <label className={label}>
            Instruction{" "}
            <span className={lineHint}>
              e.g. This AI answer has 2 mistakes. Tap them.
            </span>
            <textarea
              name="prompt"
              rows={2}
              maxLength={500}
              defaultValue={data.prompt ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Text with mistakes{" "}
            <span className={lineHint}>
              Write each mistake as [wrong words|why it&apos;s wrong]. Up to{" "}
              {MAX_MISTAKES}. Learners don&apos;t see the brackets.
            </span>
            <textarea
              name="text"
              rows={6}
              maxLength={4000}
              defaultValue={
                data.text ??
                "The Eiffel Tower is in Paris. [It was built in 1999.|It was finished in 1889. AI tools can state wrong dates confidently.]"
              }
              className={input}
            />
          </label>
          <label className={label}>
            Explanation (optional){" "}
            <span className={lineHint}>Shown after learners check.</span>
            <textarea
              name="explanation"
              rows={2}
              maxLength={800}
              defaultValue={data.explanation ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "code":
      return (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              File name (optional){" "}
              <span className={lineHint}>e.g. tests/login.spec.ts</span>
              <input
                name="title"
                maxLength={120}
                defaultValue={data.title ?? ""}
                spellCheck={false}
                className={input}
              />
            </label>
            <label className={label}>
              Language (optional){" "}
              <span className={lineHint}>e.g. TypeScript, Markdown, YAML</span>
              <input
                name="language"
                maxLength={40}
                defaultValue={data.language ?? ""}
                className={input}
              />
            </label>
          </div>
          <label className={label}>
            Code{" "}
            <span className={lineHint}>
              Pasted exactly as it is, spaces included. Up to {MAX_CODE_LINES}{" "}
              lines. Learners get a Copy button.
            </span>
            <textarea
              name="code"
              rows={10}
              maxLength={12000}
              defaultValue={data.code ?? ""}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              className={`${input} font-mono text-sm`}
            />
          </label>
          <label className={label}>
            Caption (optional)
            <input
              name="caption"
              maxLength={300}
              defaultValue={data.caption ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "terminal":
      return (
        <>
          <label className={label}>
            Heading (optional){" "}
            <span className={lineHint}>
              Shown as &quot;Type this in your terminal&quot; if empty.
            </span>
            <input
              name="title"
              maxLength={120}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Commands{" "}
            <span className={lineHint}>
              One on each line, without the $. Learners see a $ before each, and
              Copy copies only the commands.
            </span>
            <textarea
              name="commands"
              rows={4}
              maxLength={4000}
              defaultValue={data.commands ?? ""}
              placeholder={"npm init playwright@latest\nnpx playwright test"}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              className={`${input} font-mono text-sm`}
            />
          </label>
          <label className={label}>
            What learners should see (optional){" "}
            <span className={lineHint}>
              The output, so learners can check it worked.
            </span>
            <textarea
              name="output"
              rows={5}
              maxLength={8000}
              defaultValue={data.output ?? ""}
              placeholder={"Running 3 tests using 3 workers\n  3 passed (4.2s)"}
              spellCheck={false}
              wrap="off"
              className={`${input} font-mono text-sm`}
            />
          </label>
          <label className={label}>
            Caption (optional)
            <input
              name="caption"
              maxLength={300}
              defaultValue={data.caption ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "hotspots":
      return (
        <>
          <label className={label}>
            Instruction (optional){" "}
            <span className={lineHint}>
              e.g. Tap each number to see the signs of a fake message.
            </span>
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Describe the picture{" "}
            <span className={lineHint}>For people who can&apos;t see it.</span>
            <input
              name="alt"
              maxLength={300}
              defaultValue={data.alt ?? ""}
              className={input}
            />
          </label>
          <PictureEditor
            actor={actor}
            course={course}
            mediaId={data.mediaId ?? ""}
            alt={data.alt ?? ""}
            points={pointsOf(data.points)}
            max={MAX_POINTS}
          />
        </>
      );
    case "part":
      return (
        <>
          <label className={label}>
            {step ? "Step name" : "Part name"}{" "}
            <span className={lineHint}>
              {step
                ? "e.g. The big idea, Try it yourself"
                : "e.g. Watch, Learn, Try it, Reflect"}
            </span>
            <input
              name="title"
              maxLength={80}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Introduction (optional){" "}
            <span className={lineHint}>
              One or two sentences about this {step ? "step" : "part"}.
            </span>
            <textarea
              name="intro"
              rows={2}
              maxLength={400}
              defaultValue={data.intro ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "explain":
      return (
        <>
          <label className={label}>
            Key idea{" "}
            <span className={lineHint}>
              One sentence learners should remember.
            </span>
            <input
              name="idea"
              maxLength={200}
              defaultValue={data.idea ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Explanation{" "}
            <span className={lineHint}>
              Plain words. Leave an empty line between paragraphs.
            </span>
            <textarea
              name="body"
              rows={5}
              maxLength={4000}
              defaultValue={data.body ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            In other words (optional){" "}
            <span className={lineHint}>
              The same idea, said even more simply.
            </span>
            <input
              name="plain"
              maxLength={300}
              defaultValue={data.plain ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Example from everyday life (optional)
            <textarea
              name="example"
              rows={3}
              maxLength={1000}
              defaultValue={data.example ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "steps":
      return (
        <>
          <label className={label}>
            Heading (optional)
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Steps{" "}
            <span className={lineHint}>
              One step on each line, 2 to 12 steps.
            </span>
            <textarea
              name="steps"
              rows={6}
              maxLength={4000}
              defaultValue={data.steps ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "compare":
      return (
        <>
          <label className={label}>
            Heading (optional)
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="grid content-start gap-3">
              <label className={label}>
                Left side name
                <input
                  name="leftLabel"
                  maxLength={80}
                  defaultValue={data.leftLabel ?? ""}
                  className={input}
                />
              </label>
              <label className={label}>
                Left side points{" "}
                <span className={lineHint}>One on each line.</span>
                <textarea
                  name="left"
                  rows={5}
                  maxLength={3600}
                  defaultValue={data.left ?? ""}
                  className={input}
                />
              </label>
            </div>
            <div className="grid content-start gap-3">
              <label className={label}>
                Right side name
                <input
                  name="rightLabel"
                  maxLength={80}
                  defaultValue={data.rightLabel ?? ""}
                  className={input}
                />
              </label>
              <label className={label}>
                Right side points{" "}
                <span className={lineHint}>One on each line.</span>
                <textarea
                  name="right"
                  rows={5}
                  maxLength={3600}
                  defaultValue={data.right ?? ""}
                  className={input}
                />
              </label>
            </div>
          </div>
        </>
      );
    case "glossary":
      return (
        <>
          <label className={label}>
            Heading (optional){" "}
            <span className={lineHint}>
              Shown as &quot;Key words&quot; if empty.
            </span>
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Words{" "}
            <span className={lineHint}>
              One on each line, written as Word: what it means.
            </span>
            <textarea
              name="terms"
              rows={6}
              maxLength={10000}
              defaultValue={data.terms ?? ""}
              placeholder={"Prompt: what you type to ask an AI tool something"}
              className={input}
            />
          </label>
        </>
      );
    case "chat":
      return (
        <>
          <label className={label}>
            Heading (optional)
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Messages{" "}
            <span className={lineHint}>
              One on each line, written as Name: message. Names like AI, Chatbot
              or Assistant show on the left as the AI tool; everyone else on the
              right.
            </span>
            <textarea
              name="lines"
              rows={7}
              maxLength={30000}
              defaultValue={data.lines ?? ""}
              placeholder={
                "Maya: Can you help me write a short email to my landlord?\nAI: Of course. What would you like to say?"
              }
              className={input}
            />
          </label>
        </>
      );
    case "story": {
      let scenes: {
        image: string;
        alt: string;
        audio: string;
        script: string;
      }[] = [];
      try {
        scenes = JSON.parse(data.scenes ?? "[]");
      } catch {}
      return (
        <>
          <label className={label}>
            Story title
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Introduction (optional)
            <textarea
              name="intro"
              rows={2}
              maxLength={600}
              defaultValue={data.intro ?? ""}
              className={input}
            />
          </label>
          <StoryEditor
            actor={actor}
            course={course}
            scenes={scenes}
            max={MAX_SCENES}
          />
        </>
      );
    }
    case "video":
      return (
        <>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold">
              Where the video is
            </legend>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="source"
                value="link"
                defaultChecked={data.source !== "upload"}
                className="size-5 accent-brand"
              />
              A YouTube or Vimeo link
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="source"
                value="upload"
                defaultChecked={data.source === "upload"}
                className="size-5 accent-brand"
              />
              A video file I upload
            </label>
          </fieldset>
          <label className={label}>
            YouTube or Vimeo link{" "}
            <span className={lineHint}>Shorts links work too.</span>
            <input
              name="url"
              type="url"
              maxLength={400}
              defaultValue={data.url ?? ""}
              className={input}
            />
          </label>
          <MediaUpload
            actor={actor}
            course={course}
            want="video"
            name="mediaId"
            value={data.mediaId ?? ""}
            selects={{ name: "source", value: "upload" }}
            label="Video file"
            hint="MP4 or WebM. 720p keeps files small."
          />
          <label className={label}>
            Video title{" "}
            <span className={lineHint}>Read out by screen readers.</span>
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Caption (optional)
            <input
              name="caption"
              maxLength={300}
              defaultValue={data.caption ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Transcript (optional){" "}
            <span className={lineHint}>
              Everything that&apos;s said, for people who can&apos;t listen.
            </span>
            <textarea
              name="transcript"
              rows={3}
              maxLength={20000}
              defaultValue={data.transcript ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "audio":
      return (
        <>
          <label className={label}>
            Title (optional)
            <input
              name="title"
              maxLength={160}
              defaultValue={data.title ?? ""}
              className={input}
            />
          </label>
          <MediaUpload
            actor={actor}
            course={course}
            want="audio"
            record
            name="mediaId"
            value={data.mediaId ?? ""}
            label="Recording"
            hint="record here, or upload MP3, M4A or WAV"
          />
          <label className={label}>
            Transcript{" "}
            <span className={lineHint}>
              What&apos;s said, for people who can&apos;t listen.
            </span>
            <textarea
              name="transcript"
              rows={4}
              maxLength={20000}
              defaultValue={data.transcript ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "question":
      return (
        <>
          <label className={label}>
            Question
            <textarea
              name="prompt"
              rows={2}
              maxLength={500}
              defaultValue={data.prompt ?? ""}
              className={input}
            />
          </label>
          <Options kind="question" data={data} />
          <label className={label}>
            Why that&apos;s the answer (optional)
            <textarea
              name="explanation"
              rows={2}
              maxLength={800}
              defaultValue={data.explanation ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "choice":
      return (
        <>
          <label className={label}>
            The situation{" "}
            <span className={lineHint}>
              Set the scene and ask what they would do.
            </span>
            <textarea
              name="prompt"
              rows={3}
              maxLength={500}
              defaultValue={data.prompt ?? ""}
              className={input}
            />
          </label>
          <Options kind="choice" data={data} />
        </>
      );
    case "sort":
      return (
        <>
          <label className={label}>
            What to sort
            <input
              name="prompt"
              maxLength={500}
              defaultValue={data.prompt ?? ""}
              placeholder="Which of these use AI?"
              className={input}
            />
          </label>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="grid content-start gap-3">
              <label className={label}>
                First group
                <input
                  name="groupA"
                  maxLength={60}
                  defaultValue={data.groupA ?? ""}
                  placeholder="Uses AI"
                  className={input}
                />
              </label>
              <label className={label}>
                Cards that belong in the first group{" "}
                <span className={lineHint}>One on each line.</span>
                <textarea
                  name="itemsA"
                  rows={4}
                  maxLength={2600}
                  defaultValue={data.itemsA ?? ""}
                  className={input}
                />
              </label>
            </div>
            <div className="grid content-start gap-3">
              <label className={label}>
                Second group
                <input
                  name="groupB"
                  maxLength={60}
                  defaultValue={data.groupB ?? ""}
                  placeholder="Doesn't use AI"
                  className={input}
                />
              </label>
              <label className={label}>
                Cards that belong in the second group{" "}
                <span className={lineHint}>One on each line.</span>
                <textarea
                  name="itemsB"
                  rows={4}
                  maxLength={2600}
                  defaultValue={data.itemsB ?? ""}
                  className={input}
                />
              </label>
            </div>
          </div>
          <label className={label}>
            Explanation after checking (optional)
            <textarea
              name="explanation"
              rows={2}
              maxLength={800}
              defaultValue={data.explanation ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "text":
      return (
        <>
          <label className={label}>
            Heading (optional)
            <input
              name="heading"
              maxLength={160}
              defaultValue={data.heading ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Text{" "}
            <span className={lineHint}>
              Leave an empty line between paragraphs.
            </span>
            <textarea
              name="body"
              rows={7}
              maxLength={8000}
              defaultValue={data.body ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "tip":
      return (
        <>
          <label className={label}>
            Kind of note
            <select
              name="tone"
              defaultValue={data.tone ?? "tip"}
              className={input}
            >
              <option value="tip">Tip (green)</option>
              <option value="warning">Watch out (peach)</option>
            </select>
          </label>
          <label className={label}>
            Note
            <textarea
              name="body"
              rows={3}
              maxLength={1000}
              defaultValue={data.body ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "image":
      return (
        <>
          {data.mediaId && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/course-media/${data.mediaId}`}
              alt={data.alt}
              className="max-h-64 w-auto rounded-2xl border border-line object-contain"
            />
          )}
          <label className={label}>
            {data.mediaId ? "Replace the image (optional)" : "Image"}{" "}
            <span className={lineHint}>
              PNG, JPEG, GIF or WebP, up to 1.5 MB. It uploads when you save
              this block.
            </span>
            <input
              name="file"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="text-sm"
            />
          </label>
          <label className={label}>
            Describe the image (alt text){" "}
            <span className={lineHint}>For people who can&apos;t see it.</span>
            <input
              name="alt"
              maxLength={300}
              defaultValue={data.alt ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Caption (optional)
            <input
              name="caption"
              maxLength={300}
              defaultValue={data.caption ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "link":
      return (
        <>
          <label className={label}>
            Button text
            <input
              name="label"
              maxLength={120}
              defaultValue={data.label ?? ""}
              className={input}
            />
          </label>
          <label className={label}>
            Link (starting with https://)
            <input
              name="url"
              type="url"
              maxLength={600}
              defaultValue={data.url ?? ""}
              className={input}
            />
          </label>
        </>
      );
    case "reflection":
      return (
        <label className={label}>
          Question for learners to think about
          <textarea
            name="prompt"
            rows={2}
            maxLength={500}
            defaultValue={data.prompt ?? ""}
            className={input}
          />
        </label>
      );
  }
}

// ---------------------------------------------------------------------------
// Preview

export function LessonPreviewView({
  backHref,
  title,
  summary,
  minutes,
  blocks,
  questions,
  layout = "one",
  heading: Heading = "h1",
}: {
  heading?: "h1" | "h2";
  backHref: string;
  title: string;
  summary: string;
  minutes: number;
  blocks: {
    id: string;
    type: string;
    data: Record<string, string>;
    route?: string | null;
  }[];
  questions: number;
  layout?: "one" | "two";
}) {
  return (
    <div className="grid gap-6">
      <p
        className="rounded-2xl bg-blush p-4 text-sm font-semibold text-navy"
        role="note"
      >
        Preview: this is how learners see the lesson.{" "}
        <Link href={backHref} className="underline underline-offset-4">
          Back to editing
        </Link>
      </p>
      <header className="rounded-[2rem] bg-hero-lavender p-6 sm:p-8">
        <Heading className="text-[clamp(1.8rem,4vw,2.6rem)] font-bold leading-tight">
          {title}
        </Heading>
        {summary && (
          <p className="mt-3 max-w-[65ch] leading-relaxed text-ink">
            {summary}
          </p>
        )}
        {minutes > 0 && (
          <p className="mt-3 text-sm font-semibold text-navy">
            About {minutes} minutes
          </p>
        )}
      </header>
      <LessonContent
        blocks={blocks}
        layout={layout}
        heading={Heading === "h1" ? "h2" : "h3"}
        next={{
          href: "#after-lesson",
          label: questions ? "Take the knowledge check" : "Finish the lesson",
        }}
      />
      <p
        id="after-lesson"
        className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 text-ink"
      >
        {layout === "two" && (
          <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-navy">
            Step 2 · {questions ? "Check it" : "Finish"}
          </span>
        )}
        {questions
          ? `Then a knowledge check with ${questions} ${questions === 1 ? "question" : "questions"}. Learners need 70% to finish the lesson.`
          : 'Then learners press "Mark as done" to finish the lesson.'}
      </p>
    </div>
  );
}
