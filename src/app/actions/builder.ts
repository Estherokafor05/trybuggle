"use server";
// Every change made in the lesson builder. Each one checks who is building:
// a Buggle Learn admin (actor "admin"), or an owner or manager of an
// organisation whose plan includes its own courses (actor = the org's slug).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { actorFrom } from "@/server/builder-actor";
import {
  addBlock,
  addItem,
  addTemplate,
  addSection,
  createCourse,
  deleteBlock,
  deleteCourse,
  deleteItem,
  deleteSection,
  duplicateBlock,
  ensureCheck,
  moveBlock,
  moveItem,
  moveSection,
  removeCheck,
  renameSection,
  reorderBlocks,
  switchTab,
  updateBlock,
  updateCourse,
  updateCourseType,
  updateItem,
} from "@/server/builder";
import { parseQuestionForm, saveQuestions } from "@/server/question-editor";

export type BuilderState = { error?: string; saved?: number };

const text = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};
const id = (form: FormData, name: string) => {
  const v = text(form, name);
  return /^[0-9a-f-]{36}$/i.test(v) ? v : "";
};
const direction = (form: FormData) => (text(form, "direction") === "up" ? "up" : "down");

/** Goes back to a builder page, refreshed, and to the right place on it. */
function go(path: string, notice?: string, hash?: string): never {
  revalidatePath(path);
  redirect(`${path}${notice ? `?notice=${notice}` : ""}${hash ? `#${hash}` : ""}`);
}

export async function builderAction(_state: BuilderState, form: FormData): Promise<BuilderState> {
  const actor = await actorFrom(form);
  if ("error" in actor) return actor;
  const b = actor.builder;
  const course = id(form, "course");
  const item = id(form, "item");
  const block = id(form, "block");
  const section = id(form, "section");
  const coursePage = `${actor.base}/${course}`;
  const lessonPage = `${coursePage}/lessons/${item}`;

  switch (text(form, "op")) {
    case "course.create": {
      const out = await createCourse(b, form.get("title"));
      if ("error" in out) return out;
      await actor.log("builder.course_created", out.id, { title: text(form, "title") });
      go(`${actor.base}/${out.id}`, "course-created");
    }
    case "course.save": {
      const status = text(form, "status");
      const out = await updateCourse(b, course, { title: form.get("title"), summary: form.get("summary"), status });
      if ("error" in out) return out;
      await actor.log("builder.course_saved", course, { status });
      go(coursePage, status === "published" ? "course-published" : "course-saved");
    }
    case "course.type": {
      const out = await updateCourseType(b, course, {
        kind: text(form, "kind"),
        foundation: form.get("foundation") === "on",
        freeChapters: text(form, "freeChapters") || "0",
        position: text(form, "position") || "100",
        pointsToOpen: form.has("pointsToOpen") ? text(form, "pointsToOpen") : undefined,
      });
      if ("error" in out) return out;
      await actor.log("builder.course_type", course, { kind: text(form, "kind"), foundation: form.get("foundation") === "on", pointsToOpen: text(form, "pointsToOpen") || null });
      go(coursePage, "course-type-saved");
    }
    case "course.delete": {
      if (text(form, "confirm") !== "on") return { error: "Tick the box to confirm you want to delete this course." };
      if (!(await deleteCourse(b, course))) return { error: "That course no longer exists." };
      await actor.log("builder.course_deleted", course);
      go(actor.base, "course-deleted");
    }
    case "section.add": {
      const out = await addSection(b, course, form.get("title"));
      if ("error" in out) return out;
      await actor.log("builder.section_added", course, { section: out.id, title: text(form, "title") });
      go(coursePage, "module-added", `module-${out.id}`);
    }
    case "section.rename": {
      const out = await renameSection(b, section, form.get("title"));
      if ("error" in out) return out;
      await actor.log("builder.section_renamed", course, { section, title: text(form, "title") });
      go(coursePage, "module-saved", `module-${section}`);
    }
    case "section.delete": {
      const out = await deleteSection(b, section);
      if ("error" in out) return out;
      await actor.log("builder.section_deleted", course, { section });
      go(coursePage, "module-deleted");
    }
    case "section.move":
      await moveSection(b, section, direction(form));
      await actor.log("builder.section_moved", course, { section, direction: text(form, "direction") });
      go(coursePage, undefined, `module-${section}`);
    case "item.add": {
      const out = await addItem(b, section, form.get("title"));
      if ("error" in out) return out;
      await actor.log("builder.lesson_added", course, { lesson: out.id, title: text(form, "title") });
      go(`${coursePage}/lessons/${out.id}`, "lesson-added");
    }
    case "item.move":
      await moveItem(b, item, direction(form));
      await actor.log("builder.lesson_moved", course, { lesson: item, direction: text(form, "direction") });
      go(coursePage, undefined, `lesson-${item}`);
    case "item.delete":
      if (text(form, "confirm") !== "on") return { error: "Tick the box to confirm you want to delete this lesson." };
      await deleteItem(b, item);
      await actor.log("builder.lesson_deleted", course, { lesson: item });
      go(coursePage, "lesson-deleted");
    case "item.save": {
      const layout = text(form, "layout") || undefined;
      const out = await updateItem(b, item, { title: form.get("title"), summary: form.get("summary"), minutes: form.get("minutes"), layout, computerOnly: form.get("computerOnly") === "on" });
      if ("error" in out) return out;
      await actor.log("builder.lesson_saved", course, { lesson: item, title: text(form, "title"), ...(layout ? { layout } : {}) });
      go(lessonPage, "lesson-saved");
    }
    case "block.add": {
      const out = await addBlock(b, item, text(form, "kind"), id(form, "after") || undefined, text(form, "route"));
      if ("error" in out) return out;
      await actor.log("builder.block_added", course, { lesson: item, block: out.id, kind: text(form, "kind"), ...(text(form, "route") ? { tab: text(form, "route") } : {}) });
      go(lessonPage, "block-added", `block-${out.id}`);
    }
    case "block.autosave": {
      // Saved while typing: stay on the page, and only refresh the preview.
      const out = await updateBlock(b, block, form);
      if ("error" in out) return out;
      await actor.logOnce("builder.block_saved", course, { lesson: item, block, autosave: true });
      revalidatePath(lessonPage);
      return { saved: Date.now() };
    }
    case "block.reorder": {
      const order = text(form, "order").split(",").filter((v) => /^[0-9a-f-]{36}$/i.test(v));
      const out = await reorderBlocks(b, item, order, text(form, "route"));
      if ("error" in out) return out;
      await actor.log("builder.block_moved", course, { lesson: item, order: order.length, how: "drag" });
      revalidatePath(lessonPage);
      return { saved: Date.now() };
    }
    case "block.duplicate": {
      const out = await duplicateBlock(b, block);
      if ("error" in out) return out;
      await actor.log("builder.block_added", course, { lesson: item, block: out.id, copyOf: block });
      go(lessonPage, "block-duplicated", `block-${out.id}`);
    }
    case "lesson.template": {
      const out = await addTemplate(b, item);
      if ("error" in out) return out;
      await actor.log("builder.block_added", course, { lesson: item, template: out.two ? "Read and explore steps" : "Watch, Learn, Try it, Reflect" });
      go(lessonPage, out.two ? "steps-added" : "template-added", out.two ? "tab-explore" : "blocks");
    }
    case "block.save": {
      const out = await updateBlock(b, block, form);
      if ("error" in out) return out;
      await actor.log("builder.block_saved", course, { lesson: item, block });
      go(lessonPage, "block-saved", `block-${block}`);
    }
    case "block.move":
      await moveBlock(b, block, direction(form));
      await actor.log("builder.block_moved", course, { lesson: item, block, direction: text(form, "direction") });
      go(lessonPage, undefined, `block-${block}`);
    case "block.tab": {
      const out = await switchTab(b, block);
      if ("error" in out) return out;
      await actor.log("builder.block_moved", course, { lesson: item, block, tab: out.route });
      go(lessonPage, out.route === "watch" ? "block-to-watch" : "block-to-explore", `block-${block}`);
    }
    case "block.delete":
      await deleteBlock(b, block);
      await actor.log("builder.block_deleted", course, { lesson: item, block });
      go(lessonPage, "block-deleted", "blocks");
    case "check.save": {
      const parsed = parseQuestionForm(form);
      if ("error" in parsed) return { error: parsed.error };
      const check = await ensureCheck(b, item, parsed.questions.length);
      if (!check) return { error: "That lesson no longer exists." };
      await saveQuestions(check, actor.label, parsed.questions);
      await actor.log("builder.check_saved", check, { questions: parsed.questions.length });
      go(lessonPage, "check-saved", "check");
    }
    case "check.remove":
      if (text(form, "confirm") !== "on") return { error: "Tick the box to confirm you want to remove the knowledge check." };
      await removeCheck(b, item);
      await actor.log("builder.check_removed", course, { lesson: item });
      go(lessonPage, "check-removed", "check");
  }
  return { error: "Reload the page and try again." };
}
