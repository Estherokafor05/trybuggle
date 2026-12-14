"use client";
// Uploads an image, audio or video file for a builder block, with progress,
// or records audio in the browser. Files go straight to storage; the block
// keeps only the file's id (in a hidden field, or through onChange).
import { useEffect, useRef, useState } from "react";

type Want = "image" | "audio" | "video";
const ACCEPT: Record<Want, string> = {
  image: "image/png,image/jpeg,image/gif,image/webp",
  audio: "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/webm,audio/ogg,.mp3,.m4a,.wav",
  video: "video/mp4,video/webm,video/quicktime,.mp4,.mov,.webm",
};
const small = "inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy hover:bg-lavender";

/** Browsers name some types differently from what we store. */
function typeOf(file: Blob & { name?: string }) {
  const t = (file.type || "").split(";")[0].toLowerCase();
  if (t === "audio/x-m4a" || t === "audio/m4a") return "audio/mp4";
  if (t === "audio/x-wav" || t === "audio/wave") return "audio/wav";
  if (t === "audio/mp3") return "audio/mpeg";
  if (t) return t;
  const ext = file.name?.split(".").pop()?.toLowerCase();
  return { mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm" }[ext ?? ""] ?? "";
}

function put(url: string, body: Blob, type: string, onProgress: (p: number) => void) {
  return new Promise<{ ok: boolean; error?: string }>((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve({ ok: true });
      let error = "The upload didn't finish. Try again.";
      try {
        error = JSON.parse(xhr.responseText).error ?? error;
      } catch {}
      resolve({ ok: false, error });
    };
    xhr.onerror = () => resolve({ ok: false, error: "The upload didn't finish. Check your connection and try again." });
    xhr.send(body);
  });
}

export async function uploadFile(file: Blob & { name?: string }, o: { actor: string; course: string; want: Want }, onProgress: (p: number) => void) {
  const type = typeOf(file);
  const res = await fetch("/api/builder-media", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actor: o.actor, course: o.course, name: file.name ?? "recording", type, size: file.size, want: o.want }),
  });
  const start = await res.json().catch(() => ({ error: "Reload the page and try again." }));
  if (!res.ok || start.error) return { error: start.error as string };
  const sent = await put(start.method === "direct" ? `${start.uploadUrl}?actor=${encodeURIComponent(o.actor)}` : start.uploadUrl, file, type, onProgress);
  if (!sent.ok) return { error: sent.error! };
  if (start.method === "r2") {
    const done = await fetch(`/api/builder-media/${start.id}/done`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actor: o.actor }),
    });
    const out = await done.json().catch(() => ({ error: "The upload didn't finish. Try again." }));
    if (!done.ok || out.error) return { error: out.error as string };
  }
  return { id: start.id as string };
}

export function MediaUpload({
  actor,
  course,
  want,
  label,
  hint,
  name,
  value: initial = "",
  onChange,
  record = false,
  alt = "",
  selects,
}: {
  actor: string;
  course: string;
  want: Want;
  label: string;
  hint?: string;
  /** With a name, the id goes in a hidden field of the surrounding form. */
  name?: string;
  value?: string;
  onChange?: (id: string) => void;
  record?: boolean;
  alt?: string;
  /** A radio button in the same form to tick once a file is uploaded, like "A video file I upload". */
  selects?: { name: string; value: string };
}) {
  const [value, setValue] = useState(initial);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const hidden = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const changed = useRef(false);

  // Tell the form something changed, so it saves.
  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    hidden.current?.form?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [value]);

  useEffect(() => {
    if (!recording) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [recording]);

  const set = (id: string) => {
    changed.current = true;
    setValue(id);
    onChange?.(id);
  };

  async function send(file: Blob & { name?: string }) {
    setError("");
    setProgress(0);
    const out = await uploadFile(file, { actor, course, want }, setProgress);
    setProgress(null);
    if ("error" in out) return setError(out.error ?? "The upload didn't finish. Try again.");
    if (selects) {
      const radio = hidden.current?.form?.querySelector<HTMLInputElement>(
        `input[type="radio"][name="${selects.name}"][value="${selects.value}"]`,
      );
      if (radio) radio.checked = true;
    }
    set(out.id!);
  }

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: (r.mimeType || type).split(";")[0] });
        void send(Object.assign(blob, { name: `recording.${blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm"}` }));
      };
      recorder.current = r;
      setSeconds(0);
      r.start();
      setRecording(true);
    } catch {
      setError("The microphone isn't available. Allow microphone access in your browser, or upload a file instead.");
    }
  }

  const src = value ? `/api/course-media/${value}` : "";
  return (
    <div className="grid gap-2 rounded-2xl border border-dashed border-line bg-canvas p-3">
      <p className="text-sm font-semibold">
        {label} {hint && <span className="font-normal text-muted">{hint}</span>}
      </p>
      {name && <input ref={hidden} type="hidden" name={name} value={value} />}
      {!name && <input ref={hidden} type="hidden" value={value} />}
      {src && want === "image" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt || "The uploaded picture"} className="max-h-48 w-auto rounded-xl border border-line object-contain" />
      )}
      {src && want === "audio" && <audio controls preload="none" src={src} className="w-full max-w-md" aria-label={label} />}
      {src && want === "video" && <video controls preload="metadata" src={src} className="max-h-64 w-full rounded-xl bg-deep-bg" aria-label={label} />}
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${small} cursor-pointer focus-within:ring-2 focus-within:ring-brand`}>
          {value ? "Replace file" : "Choose a file"}
          <span className="sr-only"> for {label}</span>
          <input
            type="file"
            accept={ACCEPT[want]}
            className="sr-only"
            disabled={progress !== null || recording}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void send(file);
            }}
          />
        </label>
        {record &&
          (recording ? (
            <button type="button" className={`${small} bg-peach`} onClick={() => (recorder.current?.stop(), setRecording(false))}>
              ■ Stop recording ({seconds}s)
            </button>
          ) : (
            <button type="button" className={small} disabled={progress !== null} onClick={() => void startRecording()}>
              ● Record<span className="sr-only"> {label}</span>
            </button>
          ))}
        {value && progress === null && !recording && (
          <button type="button" className={small} onClick={() => set("")}>
            Remove<span className="sr-only"> {label}</span>
          </button>
        )}
      </div>
      {progress !== null && (
        <div role="status" className="grid gap-1 text-sm">
          <span>Uploading… {Math.round(progress * 100)}%</span>
          <span className="h-2 overflow-hidden rounded-full bg-white ring-1 ring-line">
            <span className="block h-full bg-brand transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-peach p-2 text-sm leading-relaxed text-ink">
          {error}
        </p>
      )}
    </div>
  );
}
