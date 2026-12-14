// Read only an explicitly enabled, single-device copy. Never send or cache it.
function showDrafts() {
  if (document.cookie.split("; ").includes("buggle-clear-device=1")) return;
  const keys = Object.keys(localStorage).filter((k) => k.startsWith("cvp:") && !k.endsWith(".offline"));
  if (keys.length !== 1 || localStorage.getItem(keys[0] + ".offline") !== "yes") return;
  const copy = JSON.parse(localStorage.getItem(keys[0]));
  if (copy?.v !== 1) return;
  const root = document.getElementById("drafts");
  function add(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    root.append(el);
  }
  add("h2", copy.completed.length + " of 9 steps complete");
  for (const [id, label] of Object.entries({
    headline: "Headline",
    about: "About",
    bio: "Bio",
    ask: "Introduction",
    shortBio: "Speaker bio",
    "s2.story": "Career story",
  })) {
    const value = copy.records["answers:" + id]?.data.value;
    if (value) {
      add("h3", label);
      add("p", value);
    }
  }
  for (const { kind, data, deleted } of Object.values(copy.records)) {
    if (kind !== "posts" || deleted || data.cycle !== copy.cycle || data.published_on) continue;
    const idea = copy.records["ideas:" + data.idea_id]?.data.text;
    if (idea) {
      add("h3", "Planned for " + data.planned_on);
      add("p", idea);
    }
  }
}
try {
  showDrafts();
} catch {
  /* Storage may be disabled. */
}
window.addEventListener("storage", () => document.getElementById("drafts").replaceChildren());
window.addEventListener("pagehide", () => document.getElementById("drafts").replaceChildren());
