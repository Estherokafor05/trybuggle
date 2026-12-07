import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/which-tool-for-which-job/narration.json";
import { Bubble, ChatWindow, ChoiceScreen, MayaIn, Msg, typed } from "./chatKit";
import { Card, Check, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";

// Episode 4.3: Which Tool for Which Job? Rosa's three jobs, sorted by what
// each one needs. Every comment and name on screen is made up.
const at = cueStart(narration);
const rosaColour = teal;
const samColour = "#2f5d8f";
const jobs = [
  { icon: "📅", text: "Remind volunteers about Monday’s meeting" },
  { icon: "💬", text: "Sort the summer programme feedback" },
  { icon: "✉️", text: "Draft a thank-you letter for donors" },
];
const row: React.CSSProperties = { display: "flex", alignItems: "center", gap: 16, padding: "12px 0", borderBottom: "2px solid #eceaf3" };

/** Rosa's list. `on` gives the time each job appears; `approach` replaces the job's tag. */
function List({ t, f, on, ticks = [], approach }: { t: number; f: number; on: number[]; ticks?: number[]; approach?: { text: string; colour: string; on: number }[] }) {
  return (
    <Card style={{ padding: 26 }}>
      <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>📝 Rosa’s list</div>
      {jobs.map((j, i) =>
        t >= on[i] - 0.2 ? (
          <div key={j.text} style={{ ...row, borderBottom: i === 2 ? "none" : row.borderBottom, ...pop(t, on[i]) }}>
            <span style={{ fontSize: 36 * f }}>{j.icon}</span>
            <span style={{ flex: 1, fontSize: 30 * f, fontWeight: 800 }}>{j.text}</span>
            {ticks[i] !== undefined && t >= ticks[i] - 0.1 && <span style={pop(t, ticks[i])}><Check on size={44 * f} /></span>}
            {approach && t >= approach[i].on - 0.2 && (
              <span style={{ background: approach[i].colour, color: "#fff", borderRadius: 999, padding: "6px 16px", fontSize: 22 * f, fontWeight: 800, whiteSpace: "nowrap", ...pop(t, approach[i].on) }}>{approach[i].text}</span>
            )}
          </div>
        ) : null,
      )}
    </Card>
  );
}

/* 1. Three jobs */
function ListScene({ t, mobile }: P) {
  const s = "list";
  const f = mobile ? 0.86 : 1;
  const c3 = at(s, 3);
  if (t < c3 - 0.1) {
    return (
      <>
        <Office />
        <MayaIn t={t} mobile={mobile} />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f}>Wednesday</Kicker></div>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Rosa" colour={rosaColour} f={f}>I’ve got three jobs. Could AI help?</Bubble>}
          {t >= at(s, 2) - 0.2 && <Bubble t={t} start={at(s, 2)} who="Maya" colour={violet} f={f} right>Let’s hear them.</Bubble>}
        </div>
      </>
    );
  }
  return (
    <>
      <Office />
      <MayaIn t={t} mobile={mobile} />
      <div style={beside(mobile)}>
        <List t={t} f={f} on={[c3, c3 + 2.7, c3 + 5.4]} />
        {t >= at(s, 4) - 0.2 && <div style={{ marginTop: 18, ...pop(t, at(s, 4)) }}><Kicker size={26 * f} color={samColour}>📞 Sam on speaker</Kicker></div>}
        {t >= at(s, 5) - 0.2 && <Bubble t={t} start={at(s, 5)} who="Sam" colour={samColour} f={f}>Start with what each job needs.</Bubble>}
      </div>
    </>
  );
}

/* 2. Rules, predictions, new content */
function Kinds({ t, mobile }: P) {
  const s = "kinds";
  const f = mobile ? 0.86 : 1;
  const cols = [
    { title: "A rule", icon: "⚙️", colour: teal, bg: mint, on: at(s, 0), items: [{ text: "🕘 Monday 9:00 → send the saved reminder", on: at(s, 1) }] },
    { title: "A prediction", icon: "📈", colour: violet, bg: lavender, on: at(s, 2), items: [{ text: "📥 Spam filter: might this be junk?", on: at(s, 3) }, { text: "🗺️ Journey planner: how long might it take?", on: at(s, 4) }] },
    { title: "New content", icon: "✨", colour: "#b8476a", bg: blush, on: at(s, 5), items: [{ text: "✍️ Writing tool: drafts a letter", on: at(s, 6) }, { text: "🖼️ Image tool: makes an illustration", on: at(s, 7) }] },
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: mobile ? 12 : 16 }}>
          {cols.map((c) =>
            t >= c.on - 0.2 ? (
              <Card key={c.title} style={{ background: c.bg, padding: mobile ? 18 : 24, ...pop(t, c.on) }}>
                <div style={{ fontSize: 34 * f, fontWeight: 900, color: c.colour }}>{c.icon} {c.title}</div>
                {c.items.map((x) =>
                  t >= x.on - 0.2 ? (
                    <div key={x.text} style={{ fontSize: 25 * f, fontWeight: 700, marginTop: mobile ? 8 : 14, background: "#fff", borderRadius: 14, padding: "10px 14px", ...pop(t, x.on) }}>{x.text}</div>
                  ) : null,
                )}
              </Card>
            ) : null,
          )}
        </div>
        {t >= at(s, 8) - 0.2 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            <div style={pop(t, at(s, 8))}><Kicker size={28 * f} color={ink}>Rules · predictions · new content</Kicker></div>
            {t >= at(s, 9) + 2.6 && <div style={pop(t, at(s, 9) + 2.8)}><Kicker size={28 * f} color={samColour}>📱 One app can combine them</Kicker></div>}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 4. The reminder */
function Reminder({ t, mobile }: P) {
  const s = "reminder";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <List t={t} f={f} on={[-1, -1, -1]} ticks={[at(s, 0) + 0.6]} approach={[{ text: "⚙️ A rule", colour: teal, on: at(s, 0) + 0.6 }, { text: "", colour: "transparent", on: 999 }, { text: "", colour: "transparent", on: 999 }]} />
        <Bubble t={t} start={at(s, 0)} who="Rosa" colour={rosaColour} f={f}>The meeting reminder.</Bubble>
        {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f} right>Exactly. You already know the message and when it should go.</Bubble>}
      </div>
    </AbsoluteFill>
  );
}

/* 5. Two hundred comments */
const themes = [
  { text: "🍰 The food", n: 64 },
  { text: "🕘 The timetable", n: 41 },
  { text: "🧒 More for children", n: 52 },
];
function Feedback({ t, mobile }: P) {
  const s = "feedback";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 7) - 0.1) {
    const checks = [
      { text: "Use an approved tool", on: at(s, 7) + 0.8 },
      { text: "Remove personal details", on: at(s, 7) + 2.6 },
      { text: "Check the themes against the comments", on: at(s, 7) + 4.2 },
      { text: "Look for serious concerns, even if they appear only once", on: at(s, 8) + 0.3 },
    ];
    return (
      <AbsoluteFill style={{ background: paper }}>
        <div style={stage(mobile)}>
          <div style={pop(t, at(s, 7))}><Kicker size={30 * f} color={teal}>Their plan for the feedback</Kicker></div>
          <Card style={{ marginTop: 22, ...pop(t, at(s, 7) + 0.4) }}>
            {checks.map((c) =>
              t >= c.on - 0.2 ? (
                <div key={c.text} style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, fontSize: 32 * f, fontWeight: 800, ...pop(t, c.on) }}>
                  <Check on size={44 * f} />
                  {c.text}
                </div>
              ) : null,
            )}
          </Card>
        </div>
      </AbsoluteFill>
    );
  }
  const count = Math.round(200 * ramp(t, at(s, 1), at(s, 1) + 1.2));
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f} color={violet}>📋 Summer programme feedback</Kicker></div>
          {t >= at(s, 1) - 0.2 && <div style={{ fontSize: 34 * f, fontWeight: 900, ...pop(t, at(s, 1)) }}>💬 {count} comments</div>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 12, marginTop: 18 }}>
          {themes.map((x, i) =>
            t >= at(s, 2) + i * 1.8 - 0.2 ? (
              <Card key={x.text} style={{ padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", ...pop(t, at(s, 2) + i * 1.8) }}>
                <span style={{ fontSize: 28 * f, fontWeight: 800 }}>{x.text}</span>
                <span style={{ fontSize: 26 * f, fontWeight: 900, color: muted }}>{x.n}</span>
              </Card>
            ) : null,
          )}
        </div>
        {t >= at(s, 3) - 0.2 && <div style={{ marginTop: 16, ...pop(t, at(s, 3)) }}><Kicker size={26 * f} color={ink}>✨ AI could suggest the main themes</Kicker></div>}
        {t >= at(s, 4) - 0.2 && <div style={{ marginTop: 14, fontSize: 26 * f, fontWeight: 700, color: muted, ...pop(t, at(s, 4)) }}>Remember the checklist that missed the first-aid requirement?</div>}
        {t >= at(s, 5) - 0.2 && (
          <Card style={{ marginTop: 16, background: blush, border: `3px solid ${red}`, padding: 20, ...pop(t, at(s, 5) + 0.6) }}>
            <div style={{ fontSize: 22 * f, color: red, fontWeight: 900 }}>⚠️ Mentioned by one person</div>
            <div style={{ fontSize: 28 * f, fontWeight: 700, marginTop: 6 }}>“The side door ramp is broken, so I couldn’t get in with my wheelchair.”</div>
            {t >= at(s, 6) + 1.2 && <div style={{ fontSize: 24 * f, fontWeight: 800, color: red, marginTop: 8, ...pop(t, at(s, 6) + 1.4) }}>Access or safety: it matters even once</div>}
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 6. The thank-you letter */
function Letter({ t, mobile }: P) {
  const s = "letter";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 4) - 0.1) {
    return (
      <>
        <Office tone="#eef6f3" />
        <MayaIn t={t} mobile={mobile} />
        <div style={beside(mobile)}>
          <Card style={{ display: "flex", gap: 16, alignItems: "center", background: mint, ...pop(t, at(s, 4) - 0.2) }}>
            <span style={{ fontSize: 48 * f }}>✉️</span>
            <span style={{ fontSize: 30 * f, fontWeight: 800 }}>Thank-you letter: checked and ready</span>
          </Card>
          <Bubble t={t} start={at(s, 4)} who="Rosa" colour={rosaColour} f={f}>That helped. I knew what I wanted to say. I needed help getting started.</Bubble>
        </div>
      </>
    );
  }
  const edited = t >= at(s, 3) + 1.6;
  const strike: React.CSSProperties = { textDecoration: edited ? "line-through" : "none", opacity: edited ? 0.55 : 1 };
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={28 * f} color={violet}>✉️ The thank-you letter</Kicker></div>
        <div style={{ marginTop: 16 }}>
          <ChatWindow f={f * 0.92}>
            {t >= at(s, 1) - 0.2 && (
              <Msg you f={f * 0.85}>
                {typed("Purpose: thank our donors for the summer programme. Tone: warm and simple. Facts: 120 children took part; the new art club ran all summer.", t, at(s, 1), at(s, 1) + 3.6)}
              </Msg>
            )}
            {t >= at(s, 2) - 0.2 && (
              <Msg f={f * 0.85}>
                <span style={{ opacity: ramp(t, at(s, 2) - 0.2, at(s, 2) + 0.4) }}>
                  Dear [name], thank you for supporting our summer programme. <span style={strike}>Your generosity has transformed countless lives.</span>
                  {edited && <b style={{ color: teal }}> Thanks to you, 120 children took part, and the new art club ran all summer.</b>}
                </span>
              </Msg>
            )}
          </ChatWindow>
        </div>
        {t >= at(s, 3) - 0.2 && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
            {[
              { text: "✓ Claims checked", on: at(s, 3) },
              { text: "✎ Phrases changed", on: at(s, 3) + 1.6 },
              { text: "🔒 Names added in the centre’s own system", on: at(s, 3) + 3.4 },
            ].map((x) =>
              t >= x.on - 0.2 ? <div key={x.text} style={pop(t, x.on)}><Kicker size={24 * f} color={x.text.startsWith("🔒") ? ink : teal}>{x.text}</Kicker></div> : null,
            )}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 7. Ask what the job involves */
function Ask({ t, mobile }: P) {
  const s = "ask";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 4) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#f6f1e6" }}>
        <div style={stage(mobile)}>
          <List
            t={t}
            f={f}
            on={[-1, -1, -1]}
            approach={[
              { text: "⚙️ Scheduled message", colour: teal, on: at(s, 4) + 0.4 },
              { text: "✨ AI themes + checks", colour: violet, on: at(s, 4) + 0.9 },
              { text: "✍️ AI draft + Rosa", colour: "#b8476a", on: at(s, 5) - 0.6 },
            ]}
          />
          {t >= at(s, 5) - 0.2 && <div style={{ marginTop: 20, ...pop(t, at(s, 5)) }}><Kicker size={30 * f} color={ink}>Three jobs, each with a clear approach</Kicker></div>}
        </div>
      </AbsoluteFill>
    );
  }
  const qs = [
    { text: "Is there a clear rule?", on: at(s, 2) },
    { text: "Are you estimating from patterns?", on: at(s, 2) + 1.7 },
    { text: "Are you creating a draft?", on: at(s, 2) + 3.6 },
    { text: "What if the result were wrong?", on: at(s, 3) + 0.4 },
    { text: "Who needs to check it?", on: at(s, 3) + 2.9 },
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", ...pop(t, at(s, 0)) }}>
          <span style={{ position: "relative", background: lavender, borderRadius: 999, padding: "8px 22px", fontSize: 30 * f, fontWeight: 900 }}>
            ✨ AI
            <span style={{ position: "absolute", left: 8, right: 8, top: "50%", height: 5, background: red, transform: "rotate(-12deg)", opacity: ramp(t, at(s, 0) + 1.2, at(s, 0) + 1.6) }} />
          </span>
          <span style={{ fontSize: 34 * f, fontWeight: 900 }}>isn’t a reason to choose a tool</span>
        </div>
        {t >= at(s, 1) - 0.2 && <div style={{ fontSize: 40 * f, fontWeight: 900, color: teal, marginTop: 22, ...pop(t, at(s, 1)) }}>Ask what the job involves</div>}
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 12, marginTop: 18 }}>
          {qs.map((q, i) =>
            t >= q.on - 0.2 ? (
              <Card key={q.text} style={{ padding: 18, fontSize: 28 * f, fontWeight: 800, background: i < 3 ? lavender : blush, ...pop(t, q.on) }}>{q.text}</Card>
            ) : null,
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 8. Your turn */
function Turn({ t, mobile }: P) {
  const s = "turn";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <Card style={pop(t, at(s, 0))}>
          <div style={{ fontSize: 26 * f, color: muted, fontWeight: 700 }}>Your turn</div>
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Think of something you do regularly.</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 36 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>Which part could a tool help with, and which part needs your judgement?</div>
          )}
        </Card>
        {t >= at(s, 1) + 1 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["⚙️ A rule", "📈 A prediction", "✨ A draft", "🧑 Your judgement"].map((x, i) => (
              <span key={x} style={{ background: i === 3 ? mint : lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1) + 1.2 + i * 0.4) }}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function WhichToolForWhichJob({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/which-tool-for-which-job/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "list" && <ListScene {...local} />}
        {scene.id === "kinds" && <Kinds {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="Which of Rosa’s jobs could a simple scheduled message handle?" />}
        {scene.id === "reminder" && <Reminder {...local} />}
        {scene.id === "feedback" && <Feedback {...local} />}
        {scene.id === "letter" && <Letter {...local} />}
        {scene.id === "ask" && <Ask {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
