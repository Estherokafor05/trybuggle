import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { BuilderNotice, LessonEditorView } from "@/components/builder/BuilderViews";
import { requireAdmin } from "@/server/admin";
import { lessonFor } from "@/server/builder";
import { checkForEditing } from "@/server/question-editor";
import { storageUsed } from "@/server/builder-media";

export const metadata: Metadata = { title: "Edit lesson" };
type Props = { params: Promise<{ courseId: string; itemId: string }>; searchParams: Promise<{ notice?: string; message?: string }> };

export default async function BuilderLessonPage({ params, searchParams }: Props) {
  const admin = await requireAdmin();
  const [{ courseId, itemId }, { notice, message }] = await Promise.all([params, searchParams]);
  const lesson = await lessonFor({ kind: "admin", email: admin.user.email }, itemId);
  if (!lesson || lesson.course.id !== courseId) notFound();
  const [check, storage] = await Promise.all([lesson.assessmentId ? checkForEditing(lesson.assessmentId) : null, storageUsed()]);
  return (
    <AdminShell current={lesson.essentials ? "/admin/course" : "/admin/builder"} email={admin.user.email}>
      <AdminHeading title={lesson.title} />
      <BuilderNotice notice={notice} message={message} />
      <LessonEditorView actor="admin" base="/admin/builder" courseId={courseId} lesson={lesson} questions={check?.questions ?? []} storage={storage} />
    </AdminShell>
  );
}
