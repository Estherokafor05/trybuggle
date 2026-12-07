import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/the-assistant-that-booked-the-wrong-hall/narration.json";
import { Bubble, ChoiceScreen, typed } from "./chatKit";
import { Card, Check, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, type Look } from "./Person";

// Episode 4.4: The Assistant That Booked the Wrong Hall. The tool, halls,
// colleges and places are all made up. No currency is shown.
const at = cueStart(narration);
const sam: Look = {
  skin: "#a86a4a",
  shade: "#8d553a",
  hair: "#1d1715",
  hairStyle: "short",
  top: "#e9f4f1",
  jacket: "#2f5d8f",
  jacketLine: "#244a74",
  trousers: "#2b3142",
};
const theo: Look = {
  skin: "#e2b48f",
  shade: "#c99876",
  hair: "#8a4b2a",
  hairStyle: "short",
  top: "#fff4d6",
  jacket: "#5f7d3a",
  jacketLine: "#4c652e",
  trousers: "#33384a",
  glasses: true,
};
const samColour = "#2f5d8f";
const theoColour = "#5f7d3a";
const request = "Find a hall for forty people on the twelfth, near the college. Book it and pay the deposit.";

function TheoIn({ t, mobile, hold = 0, mood = "calm" }: P & { hold?: number; mood?: "calm" | "thinking" | "smile" }) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={theo} time={t} hold={hold} mood={mood} />
    </div>
  );
}
/** A generic AI agent tool window. */
function AgentWindow({ children, f, status }: { children: React.ReactNode; f: number; status?: string }) {
  return (
    <div style={{ background: "#fff", border: `4px solid ${ink}`, borderRadius: 30, overflow: "hidden", boxShadow: "0 20px 50px #17243c26" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 22px", background: "#eef6f3", borderBottom: "2px solid #d5e9e2" }}>
        <span style={{ display: "inline-grid", placeItems: "center", width: 40, height: 40, borderRadius: 999, background: teal, color: "#fff", fontWeight: 900, fontSize: 18 }}>AI</span>
        <span style={{ fontSize: 28 * f, fontWeight: 800, flex: 1 }}>AI agent</span>
        {status && <span style={{ fontSize: 22 * f, fontWeight: 800, color: teal }}>{status}</span>}
      </div>
      <div style={{ padding: 24 }}>{children}</div>
    </div>
  );
}
function Tag({ children, colour = ink, bg = lavender, f }: { children: React.ReactNode; colour?: string; bg?: string; f: number }) {
  return <span style={{ display: "inline-block", background: bg, color: colour, borderRadius: 999, padding: "6px 16px", fontSize: 22 * f, fontWeight: 800 }}>{children}</span>;
}

/* 1. Book it and pay */
function Booking({ t, mobile }: P) {
  const s = "booking";
  const f = mobile ? 0.86 : 1;
  const away = t >= at(s, 4) - 0.1 && t < at(s, 5) - 0.1;
  const done = t >= at(s, 5) - 0.1;
  return (
    <>
      <Office tone="#f2f5ee" />
      <TheoIn t={t} mobile={mobile} hold={away ? 0 : 1} mood={t >= at(s, 6) - 0.1 ? "smile" : "calm"} />
      <div style={beside(mobile)}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <div style={pop(t, at(s, 0))}><Kicker size={28 * f}>Thursday</Kicker></div>
          <div style={pop(t, at(s, 0) + 1.4)}><Kicker size={28 * f} color={violet}>🎉 End-of-course party</Kicker></div>
        </div>
        {t >= at(s, 1) - 0.2 && (
          <div style={{ marginTop: 20, ...pop(t, at(s, 1)) }}>
            <AgentWindow f={f} status={done ? "✓ Done" : t >= at(s, 3) + 2 ? "Working…" : undefined}>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Tag f={f}>🌐 Uses websites</Tag>
                <Tag f={f}>📅 Makes bookings</Tag>
              </div>
              {t >= at(s, 2) - 0.2 && (
                <div style={{ marginTop: 14, background: ink, color: "#fff", borderRadius: 20, padding: "12px 18px", fontSize: 26 * f, lineHeight: 1.35 }}>
                  {typed(request, t, at(s, 2), at(s, 2) + 5.5)}
                </div>
              )}
              {t >= at(s, 3) - 0.2 && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14, ...pop(t, at(s, 3)) }}>
                  <Tag f={f} bg="#fff4e0">💳 Payment method connected</Tag>
                  <Tag f={f} bg={mint} colour={teal}>✓ Allowed to proceed</Tag>
                </div>
              )}
              {done && (
                <div style={{ marginTop: 16, background: mint, borderRadius: 18, padding: "14px 18px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 5)) }}>
                  ✅ Hall booked · Deposit paid
                </div>
              )}
            </AgentWindow>
          </div>
        )}
        {away && <div style={{ marginTop: 18, ...pop(t, at(s, 4)) }}><Kicker size={28 * f} color={muted}>☕ Making tea…</Kicker></div>}
        {t >= at(s, 6) - 0.2 && <Bubble t={t} start={at(s, 6)} who="Theo" colour={theoColour} f={f}>That was easy.</Bubble>}
      </div>
    </>
  );
}

/* 2. Two hours away */
function Address({ t, mobile }: P) {
  const s = "address";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <Card style={pop(t, at(s, 0))}>
          <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>Booking confirmation</div>
          <div style={{ fontSize: 40 * f, fontWeight: 900, marginTop: 6 }}>Riverside Hall</div>
          <div style={{ fontSize: 28 * f, marginTop: 8 }}>
            📍 <span style={{ background: t >= at(s, 1) - 0.1 ? "#ffe08a" : "transparent", borderRadius: 6, padding: "0 4px" }}>Riverside Hall, beside Northfield College, Elmbrook</span>
          </div>
          <div style={{ fontSize: 26 * f, color: muted, marginTop: 6 }}>40 people · the twelfth · Deposit paid</div>
        </Card>
        {t >= at(s, 1) - 0.2 && (
          <div style={{ marginTop: 20, ...pop(t, at(s, 1)) }}>
            <Kicker size={30 * f} color={red}>🚗 Two hours away</Kicker>
          </div>
        )}
        {t >= at(s, 2) - 0.2 && (
          <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: 16, marginTop: 20 }}>
            <Card style={{ padding: 22, background: mint, ...pop(t, at(s, 2)) }}>
              <div style={{ fontSize: 22 * f, color: teal, fontWeight: 800 }}>The hall Theo meant</div>
              <div style={{ fontSize: 30 * f, fontWeight: 800, marginTop: 4 }}>Riverside Hall</div>
              <div style={{ fontSize: 24 * f, color: muted }}>near his own college</div>
            </Card>
            <Card style={{ padding: 22, background: blush, ...pop(t, at(s, 2) + 1.5) }}>
              <div style={{ fontSize: 22 * f, color: red, fontWeight: 800 }}>The hall it booked</div>
              <div style={{ fontSize: 30 * f, fontWeight: 800, marginTop: 4 }}>Riverside Hall</div>
              <div style={{ fontSize: 24 * f, color: muted }}>near a different college</div>
            </Card>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 4. What went wrong */
function Why({ t, mobile }: P) {
  const s = "why";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={26 * f} color={samColour}>Theo shows Sam the booking</Kicker></div>
        {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Theo" colour={theoColour} f={f}>I thought it knew which college I meant.</Bubble>}
        {t >= at(s, 2) - 0.2 && <Bubble t={t} start={at(s, 2)} who="Sam" colour={samColour} f={f} right>You hadn’t given it the address.</Bubble>}
        {t >= at(s, 2) + 2.2 && <Bubble t={t} start={at(s, 2) + 2.4} who="Sam" colour={samColour} f={f} right>And it could pay before you checked.</Bubble>}
        {t >= at(s, 3) - 0.2 && (
          <div style={{ marginTop: 24, ...pop(t, at(s, 3)) }}>
            <Kicker size={28 * f} color={violet}>Three ways a tool can help</Kicker>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 5. Assistant, workflow, agent */
function Three({ t, mobile }: P) {
  const s = "three";
  const f = mobile ? 0.8 : 1;
  const agentSteps = [
    { text: "🔎 Search halls", on: at(s, 6) + 0.3 },
    { text: "⚖️ Compare prices", on: at(s, 6) + 1.3 },
    { text: "🌐 Open booking page", on: at(s, 6) + 2.4 },
    { text: "📝 Fill in form", on: at(s, 6) + 3.6 },
    { text: "↪️ Unavailable? Try another", on: at(s, 7) },
  ];
  const col: React.CSSProperties = { padding: 20, display: "flex", flexDirection: "column", gap: 8 };
  const head = (icon: string, name: string, colour: string) => (
    <div style={{ fontSize: 30 * f, fontWeight: 900, color: colour }}>{icon} {name}</div>
  );
  const line = (text: string, on: number, extra?: React.CSSProperties) =>
    t >= on - 0.2 ? <div style={{ fontSize: 22 * f, fontWeight: 700, lineHeight: 1.35, ...pop(t, on), ...extra }}>{text}</div> : null;
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={{ ...stage(mobile), top: (mobile ? 90 : 120) / (mobile ? 1.18 : 1.3) }}>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14 }}>
          <Card style={{ ...col, background: lavender, ...pop(t, at(s, 0)) }}>
            {head("✍️", "Assistant", violet)}
            {line("Suggests or prepares something", at(s, 0) + 0.8)}
            {line("You ask for an invitation → it writes a draft", at(s, 1))}
            {line("✓ You decide what happens next", at(s, 1) + 3, { color: teal })}
          </Card>
          {t >= at(s, 2) - 0.2 && (
            <Card style={{ ...col, background: mint, ...pop(t, at(s, 2)) }}>
              {head("🔗", "Workflow", teal)}
              {line("Steps set up in advance", at(s, 2) + 0.8)}
              {line("Booking form arrives → save details → send confirmation", at(s, 3))}
              {line("Some include AI along the way", at(s, 4))}
            </Card>
          )}
          {t >= at(s, 5) - 0.2 && (
            <Card style={{ ...col, background: "#fff4e0", ...pop(t, at(s, 5)) }}>
              {head("🧭", "Agent", "#9a6a10")}
              {line("Chooses its next step", at(s, 5) + 0.8)}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {agentSteps.map((x) =>
                  t >= x.on - 0.2 ? <span key={x.text} style={{ background: "#fff", borderRadius: 999, padding: "4px 12px", fontSize: 20 * f, fontWeight: 800, ...pop(t, x.on) }}>{x.text}</span> : null,
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 6. One wrong assumption */
function Chain({ t, mobile }: P) {
  const s = "chain";
  const f = mobile ? 0.86 : 1;
  const links = [
    { icon: "📍", text: "Wrong location", on: at(s, 4) + 0.6 },
    { icon: "📅", text: "Wrong booking", on: at(s, 4) + 2 },
    { icon: "💳", text: "Payment", on: at(s, 4) + 3.3 },
  ];
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <Bubble t={t} start={at(s, 0)} who="Theo" colour={theoColour} f={f}>It can look at what happened and decide what to do next?</Bubble>
        {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f} right>Yes. Within the tools and permissions it has.</Bubble>}
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 22 }}>
          {t >= at(s, 2) - 0.2 && <div style={pop(t, at(s, 2))}><Kicker size={26 * f} color={teal}>✓ Flexibility can help</Kicker></div>}
          {t >= at(s, 3) - 0.2 && <div style={pop(t, at(s, 3))}><Kicker size={26 * f} color={red}>⚠ One wrong assumption carries through</Kicker></div>}
        </div>
        {t >= at(s, 4) - 0.2 && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 24, flexWrap: mobile ? "wrap" : "nowrap" }}>
            {links.map((l, i) => (
              <React.Fragment key={l.text}>
                {i > 0 && <span style={{ fontSize: 44 * f, fontWeight: 900, color: red, opacity: ramp(t, l.on - 0.5, l.on) }}>→</span>}
                <Card style={{ padding: 18, flex: 1, textAlign: "center", background: blush, opacity: t >= l.on - 0.2 ? 1 : 0, ...pop(t, l.on) }}>
                  <div style={{ fontSize: 42 * f }}>{l.icon}</div>
                  <div style={{ fontSize: 26 * f, fontWeight: 800 }}>{l.text}</div>
                </Card>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 7. Next time */
function Next({ t, mobile }: P) {
  const s = "next";
  const f = mobile ? 0.86 : 1;
  const better = "Find three options. Show me the addresses, total costs and cancellation terms. Wait for my approval before booking or paying.";
  const details = [
    { text: "📍 Exact college address", on: at(s, 2) + 1.4 },
    { text: "📅 Full date", on: at(s, 2) + 2.6 },
    { text: "💼 Budget", on: at(s, 2) + 3.5 },
    { text: "♿ Access requirements", on: at(s, 2) + 4.5 },
  ];
  if (t < at(s, 2) - 0.1) {
    return (
      <>
        <Office tone="#f2f5ee" />
        <TheoIn t={t} mobile={mobile} hold={1} mood="thinking" />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={28 * f}>📞 Asking about cancellation</Kicker></div>
          {t >= at(s, 1) - 0.2 && (
            <Card style={{ marginTop: 20, background: "#fff4e0", ...pop(t, at(s, 1)) }}>
              <div style={{ fontSize: 32 * f, fontWeight: 800 }}>The deposit back? It depends on the booking terms.</div>
            </Card>
          )}
        </div>
      </>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 2))}><Kicker size={28 * f} color={teal}>Next time</Kicker></div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 16 }}>
          {details.map((d) => (t >= d.on - 0.2 ? <span key={d.text} style={{ ...pop(t, d.on) }}><Tag f={f} bg="#fff">{d.text}</Tag></span> : null))}
        </div>
        {t >= at(s, 3) - 0.2 && (
          <div style={{ marginTop: 22, ...pop(t, at(s, 3)) }}>
            <AgentWindow f={f}>
              <div style={{ background: ink, color: "#fff", borderRadius: 20, padding: "14px 18px", fontSize: 28 * f, lineHeight: 1.4 }}>
                {typed(better, t, at(s, 3) + 0.4, at(s, 3) + 8.4)}
              </div>
            </AgentWindow>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 8. Permissions matter */
function Permissions({ t, mobile }: P) {
  const s = "permissions";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 5) - 0.1) {
    return (
      <>
        <Office tone="#f2f5ee" />
        <TheoIn t={t} mobile={mobile} hold={0} mood="smile" />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 5))}><Kicker size={28 * f} color={muted}>☕ Now-cold tea</Kicker></div>
          {t >= at(s, 6) - 0.2 && <Bubble t={t} start={at(s, 6)} who="Theo" colour={theoColour} f={f}>Next time, I’m checking the address before celebrating.</Bubble>}
        </div>
      </>
    );
  }
  const perms = [
    { text: "Search and compare venues", on: true, at: at(s, 1) + 0.6 },
    { text: "Book and pay", on: false, at: at(s, 1) + 1.8 },
  ];
  const questions = [
    { text: "Who will receive the message?", on: at(s, 4) },
    { text: "Which booking will be paid for?", on: at(s, 4) + 1.8 },
    { text: "Which files will be deleted?", on: at(s, 4) + 3.4 },
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 38 * f, fontWeight: 900, ...pop(t, at(s, 0)) }}>Clear instructions help, but permissions matter too</div>
        {t >= at(s, 1) - 0.2 && (
          <Card style={{ marginTop: 18, padding: 22, ...pop(t, at(s, 1)) }}>
            <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>⚙️ Agent permissions (example)</div>
            {perms.map((p) =>
              t >= p.at - 0.2 ? (
                <div key={p.text} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10, fontSize: 28 * f, fontWeight: 800, ...pop(t, p.at) }}>
                  <span style={{ display: "inline-grid", placeItems: "center", width: 40 * f, height: 40 * f, borderRadius: 999, background: p.on ? teal : red, color: "#fff", fontSize: 22 * f }}>{p.on ? "✓" : "✕"}</span>
                  {p.text}
                </div>
              ) : null,
            )}
            {t >= at(s, 2) - 0.2 && (
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10, fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 2)) }}>
                <Check on size={40 * f} />
                Ask me before any action
              </div>
            )}
          </Card>
        )}
        {t >= at(s, 3) - 0.2 && <div style={{ marginTop: 18, ...pop(t, at(s, 3)) }}><Kicker size={26 * f} color={violet}>🔍 Look at the exact details</Kicker></div>}
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 12, marginTop: 14 }}>
          {questions.map((q) =>
            t >= q.on - 0.2 ? (
              <Card key={q.text} style={{ padding: 18, background: lavender, fontSize: 26 * f, fontWeight: 800, ...pop(t, q.on) }}>{q.text}</Card>
            ) : null,
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 9. Your turn */
function Turn({ t, mobile }: P) {
  const s = "turn";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <Card style={pop(t, at(s, 0))}>
          <div style={{ fontSize: 26 * f, color: muted, fontWeight: 700 }}>Your turn</div>
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Think of a task you might give an AI agent.</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 36 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>What could it do by itself, and where should it wait for you?</div>
          )}
        </Card>
        {t >= at(s, 1) + 1 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            <span style={{ background: mint, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1) + 1.2) }}>🔎 By itself: search and compare</span>
            <span style={{ background: "#fff4e0", borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1) + 1.8) }}>✋ Wait: send, pay or delete</span>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function TheAssistantThatBookedTheWrongHall({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/the-assistant-that-booked-the-wrong-hall/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "booking" && <Booking {...local} />}
        {scene.id === "address" && <Address {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="Where would you have wanted the tool to stop and ask Theo?" />}
        {scene.id === "why" && <Why {...local} />}
        {scene.id === "three" && <Three {...local} />}
        {scene.id === "chain" && <Chain {...local} />}
        {scene.id === "next" && <Next {...local} />}
        {scene.id === "permissions" && <Permissions {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
