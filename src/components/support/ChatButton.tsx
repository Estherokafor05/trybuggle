"use client";
// Live chat with the team, through Crisp. Nothing from Crisp loads until the
// person clicks, so visitors who never ask aren't tracked by it.
import { useState } from "react";

type CrispWindow = Window & { $crisp?: unknown[][]; CRISP_WEBSITE_ID?: string };

export function ChatButton({ websiteId, email, name, className }: { websiteId: string; email?: string | null; name?: string | null; className?: string }) {
  const [state, setState] = useState<"idle" | "loading" | "open" | "failed">("idle");
  function open() {
    const w = window as CrispWindow;
    if (w.$crisp && document.getElementById("crisp-chat")) {
      w.$crisp.push(["do", "chat:open"]);
      return;
    }
    setState("loading");
    w.$crisp = [];
    w.CRISP_WEBSITE_ID = websiteId;
    if (email) w.$crisp.push(["set", "user:email", [email]]);
    if (name) w.$crisp.push(["set", "user:nickname", [name]]);
    w.$crisp.push(["do", "chat:open"]);
    const script = document.createElement("script");
    script.id = "crisp-chat";
    script.src = "https://client.crisp.chat/l.js";
    script.async = true;
    script.onload = () => setState("open");
    script.onerror = () => setState("failed");
    document.head.appendChild(script);
  }
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" onClick={open} className={className} aria-describedby="chat-note">
        <span aria-hidden="true">💬</span> {state === "loading" ? "Opening chat…" : "Chat with us"}
      </button>
      <span id="chat-note" className="text-xs text-muted">
        {state === "failed" ? "The chat couldn't open. Please send us a request instead." : "Opens a chat run by Crisp. If we're away, leave a message and we'll email you."}
      </span>
    </span>
  );
}
