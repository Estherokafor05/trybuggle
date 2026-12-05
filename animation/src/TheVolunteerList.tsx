import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/the-volunteer-list/narration.json";
import { Bubble, ChatWindow, ChoiceScreen, MayaIn, Msg, typed } from "./chatKit";
import { Card, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, type Look } from "./Person";

// Episode 3.1: The Volunteer List. Every member detail on screen is made up,
// and phone numbers are shown masked so none can be a real number.
const at = cueStart(narration);
const grace: Look = {
  skin: "#c98f6b",
  shade: "#ae7656",
  hair: "#3a2418",
  hairStyle: "bun",
  top: "#fff6dc",
  jacket: "#3f8f6b",
  jacketLine: "#327556",
  trousers: "#2f3550",
  lanyard: "#e8a33d",
};
function GraceIn({ t, mobile, hold = 0, mood = "calm" }: P & { hold?: number; mood?: "calm" | "thinking" | "smile" }) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={grace} time={t} hold={hold} mood={mood} />
    </div>
  );
}
const mark = (on: boolean, colour = "#ffe08a"): React.CSSProperties => ({
  background: on ? colour : "transparent",
  borderRadius: 6,
  padding: "0 4px",
});
const members = [
  { name: "A. Mensah", phone: "0••• ••• 214", address: "12 Elm Road", note: "Needs a lift on Tuesdays" },
  { name: "J. Okoro", phone: "0••• ••• 587", address: "4 Park View", note: "Uses a wheelchair" },
  { name: "A. Mensah", phone: "0••• ••• 214", address: "12 Elm Road", note: "Needs a lift on Tuesdays" },
];

/* 1. Word has spread */
function Word({ t, mobile }: P) {
  const s = "word";
  const f = mobile ? 0.86 : 1;
  return (
    <>
      <Office />
      <MayaIn t={t} mobile={mobile} />
      <div style={beside(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={32 * f}>After the open day</Kicker></div>
        <Card style={{ marginTop: 22, ...pop(t, at(s, 0) + 1.2) }}>
          <div style={{ fontSize: 34 * f, fontWeight: 800 }}>🏠 Word spreads around the community centre</div>
        </Card>
        {t >= at(s, 1) - 0.2 && (
          <>
            <Bubble t={t} start={at(s, 1)} who="Volunteer" colour={teal} f={f}>If you need help with something, ask Maya.</Bubble>
            {t >= at(s, 1) + 2.2 && <Bubble t={t} start={at(s, 1) + 2.4} who="Member" colour="#e8a33d" f={f} right>She knows about AI.</Bubble>}
          </>
        )}
      </div>
    </>
  );
}

/* 2. A messy spreadsheet */
function Sheet({ f, highlight }: { f: number; highlight: { twice: boolean; columns: boolean } }) {
  const cell: React.CSSProperties = { padding: "10px 14px", borderBottom: "2px solid #e6e2f2", fontSize: 26 * f, whiteSpace: "nowrap" };
  const rows = [
    ["A. Mensah", "12 Elm Road", "0••• ••• 214"],
    ["J. Okoro", "0••• ••• 587", "4 Park View"],
    ["A. Mensah", "12 Elm Road", "0••• ••• 214"],
    ["P. Silva", "0••• ••• 903", "9 Mill Lane"],
  ];
  return (
    <div style={{ background: "#fff", borderRadius: 18, overflow: "hidden", border: `3px solid ${ink}` }}>
      <div style={{ background: "#e9f4ee", padding: "10px 16px", fontSize: 22 * f, fontWeight: 800, color: muted }}>📊 Members.xlsx</div>
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>{["Name", "Address", "Phone"].map((h) => <th key={h} style={{ ...cell, textAlign: "left", color: muted }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const dup = highlight.twice && (i === 0 || i === 2);
            return (
              <tr key={i} style={{ background: dup ? blush : "transparent" }}>
                {r.map((c, j) => {
                  const wrong = highlight.columns && ((i === 1 || i === 3) && j > 0);
                  return <td key={j} style={{ ...cell, ...(wrong ? { background: "#ffe08a" } : {}) }}>{c}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
function Spreadsheet({ t, mobile }: P) {
  const s = "spreadsheet";
  const f = mobile ? 0.86 : 1;
  return (
    <>
      <Office tone="#f3f6ee" />
      <GraceIn t={t} mobile={mobile} hold={t >= at(s, 1) ? 1 : 0} mood={t >= at(s, 4) - 0.1 ? "thinking" : "calm"} />
      <div style={beside(mobile)}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f}>Monday morning</Kicker></div>
          <div style={pop(t, at(s, 0) + 1.4)}><Kicker size={30 * f} color={violet}>New volunteer: Grace</Kicker></div>
        </div>
        {t >= at(s, 1) - 0.2 && (
          <div style={{ marginTop: 20, ...pop(t, at(s, 1)) }}>
            <div style={{ fontSize: 26 * f, color: muted, fontWeight: 700, marginBottom: 10 }}>From Rosa: “Could you tidy this?”</div>
            <Sheet f={f} highlight={{ twice: t >= at(s, 2), columns: t >= at(s, 3) }} />
          </div>
        )}
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 16 }}>
          {t >= at(s, 2) - 0.2 && <div style={pop(t, at(s, 2))}><Kicker size={26 * f} color={red}>Listed twice</Kicker></div>}
          {t >= at(s, 3) - 0.2 && <div style={pop(t, at(s, 3))}><Kicker size={26 * f} color="#9a6a10">Wrong columns</Kicker></div>}
          {t >= at(s, 4) - 0.2 && <div style={pop(t, at(s, 4))}><Kicker size={26 * f} color={ink}>⏳ All morning?</Kicker></div>}
        </div>
      </div>
    </>
  );
}

/* 3. The whole list */
function Paste({ t, mobile }: P) {
  const s = "paste";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    return (
      <>
        <Office tone="#f3f6ee" />
        <GraceIn t={t} mobile={mobile} mood="smile" hold={1} />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={34 * f} color={violet}>💡 An idea</Kicker></div>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Grace" colour="#3f8f6b" f={f}>I could ask that AI tool Maya uses.</Bubble>}
        </div>
      </>
    );
  }
  const cols = [
    { key: "name", label: "Names", on: at(s, 3) },
    { key: "phone", label: "Phone numbers", on: at(s, 3) + 0.9 },
    { key: "address", label: "Home addresses", on: at(s, 3) + 1.7 },
    { key: "note", label: "Notes", on: at(s, 4) },
  ] as const;
  const send = t >= at(s, 6) - 0.1;
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <ChatWindow f={f}>
          <div style={{ border: "3px dashed #c9c3e8", borderRadius: 18, padding: 16, ...pop(t, at(s, 2)) }}>
            <div style={{ fontSize: 20 * f, color: muted, fontWeight: 700 }}>Pasted from Members.xlsx · 214 rows</div>
            {members.map((m, i) => (
              <div key={i} style={{ fontSize: (mobile ? 22 : 26) * f, marginTop: 8, lineHeight: 1.5 }}>
                {cols.map((c) => (
                  <span key={c.key} style={{ ...mark(t >= c.on, c.key === "note" ? "#f7c6bb" : "#ffe08a"), marginRight: 10 }}>
                    {m[c.key]}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 16 }}>
            <div style={{ flex: 1, border: "2px solid #d9d6e4", borderRadius: 999, padding: "12px 22px", fontSize: 30 * f, minHeight: 40 }}>
              {typed("Please tidy this list.", t, at(s, 5) + 0.3, at(s, 5) + 1.8)}
            </div>
            <div style={{ background: send ? violet : "#c9c3e8", color: "#fff", borderRadius: 999, padding: "12px 26px", fontSize: 28 * f, fontWeight: 900, transform: `scale(${send ? 1 + 0.05 * Math.sin(t * 8) : 1})` }}>
              Send ➤
            </div>
          </div>
        </ChatWindow>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
          {cols.map((c) =>
            t >= c.on - 0.2 ? (
              <span key={c.key} style={{ background: "#fff", border: `3px solid ${c.key === "note" ? red : "#e8a33d"}`, borderRadius: 999, padding: "6px 18px", fontSize: 26 * f, fontWeight: 800, ...pop(t, c.on) }}>
                {c.key === "note" ? "Who needs help getting to the centre" : c.label}
              </span>
            ) : null,
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 5. Has that gone yet? */
function Stop({ t, mobile }: P) {
  const s = "stop";
  const f = mobile ? 0.86 : 1;
  const explain = t >= at(s, 5) - 0.1;
  if (!explain) {
    return (
      <AbsoluteFill style={{ background: "#f6f1e6" }}>
        <div style={stage(mobile)}>
          <Bubble t={t} start={at(s, 0)} who="Maya" colour={violet} f={f}>Grace, has that gone yet?</Bubble>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Grace" colour="#3f8f6b" f={f} right>Not yet. Why?</Bubble>}
          {t >= at(s, 2) - 0.2 && <Bubble t={t} start={at(s, 2)} who="Maya" colour={violet} f={f}>You’ve put everyone’s personal details in there.</Bubble>}
          {t >= at(s, 4) - 0.2 && <Bubble t={t} start={at(s, 4)} who="Grace" colour="#3f8f6b" f={f} right>But I’m only asking it to fix the spreadsheet.</Bubble>}
        </div>
      </AbsoluteFill>
    );
  }
  const maybes = [
    { icon: "🗄️", text: "May be kept", on: at(s, 6) + 1.4 },
    { icon: "👀", text: "May be reviewed by staff", on: at(s, 7) + 0.6 },
    { icon: "🧠", text: "May be used to improve the AI", on: at(s, 7) + 2 },
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 40 * f, fontWeight: 900, ...pop(t, at(s, 5)) }}>When you send something to an online chat tool…</div>
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 26, flexWrap: mobile ? "wrap" : "nowrap" }}>
          <Card style={{ textAlign: "center", flex: 1, background: lavender, ...pop(t, at(s, 5) + 1) }}>
            <div style={{ fontSize: 56 * f }}>💻</div>
            <div style={{ fontSize: 30 * f, fontWeight: 800 }}>Your device</div>
          </Card>
          <div style={{ fontSize: 56 * f, fontWeight: 900, color: violet, opacity: ramp(t, at(s, 5) + 2, at(s, 5) + 2.6) }}>→</div>
          <Card style={{ textAlign: "center", flex: 1, background: mint, ...pop(t, at(s, 5) + 3) }}>
            <div style={{ fontSize: 56 * f }}>🏢</div>
            <div style={{ fontSize: 30 * f, fontWeight: 800 }}>The company running it</div>
          </Card>
        </div>
        {t >= at(s, 6) - 0.2 && <div style={{ marginTop: 22, ...pop(t, at(s, 6)) }}><Kicker size={28 * f} color={muted}>Depending on the service and its settings:</Kicker></div>}
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 14 }}>
          {maybes.map((m) =>
            t >= m.on - 0.2 ? (
              <Card key={m.text} style={{ display: "flex", alignItems: "center", gap: 14, padding: 18, ...pop(t, m.on) }}>
                <span style={{ fontSize: 40 * f }}>{m.icon}</span>
                <span style={{ fontSize: 28 * f, fontWeight: 800 }}>{m.text}</span>
              </Card>
            ) : null,
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 6. A better request */
function Rewrite({ t, mobile }: P) {
  const s = "rewrite";
  const f = mobile ? 0.86 : 1;
  const request = "I have a spreadsheet with names in one column and phone numbers in another. Some rows appear twice. How can I find and remove the duplicates?";
  const end = t >= at(s, 6) - 0.1;
  if (end) {
    return (
      <>
        <Office tone="#eef6f3" />
        <GraceIn t={t} mobile={mobile} mood="smile" />
        <div style={beside(mobile)}>
          <Card style={{ display: "flex", gap: 18, alignItems: "center", background: mint, ...pop(t, at(s, 6)) }}>
            <span style={{ fontSize: 56 * f }}>🔒</span>
            <span style={{ fontSize: 34 * f, fontWeight: 800 }}>The real member details stay in the centre’s own system</span>
          </Card>
          {t >= at(s, 7) - 0.2 && <Bubble t={t} start={at(s, 7)} who="Grace" colour="#3f8f6b" f={f}>So I can get help without sending the actual list?</Bubble>}
          {t >= at(s, 8) - 0.2 && <Bubble t={t} start={at(s, 8)} who="Maya" colour={violet} f={f} right>Exactly.</Bubble>}
        </div>
      </>
    );
  }
  const gone = ramp(t, at(s, 0), at(s, 0) + 1);
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <ChatWindow f={f}>
          {t < at(s, 1) ? (
            <div style={{ border: "3px dashed #c9c3e8", borderRadius: 18, padding: 16, opacity: 1 - gone, transform: `scale(${1 - gone * 0.2})` }}>
              <div style={{ fontSize: 26 * f, color: muted, fontWeight: 700 }}>Pasted from Members.xlsx · 214 rows</div>
              <div style={{ fontSize: 30 * f, fontWeight: 800, color: red, marginTop: 8 }}>🗑 Deleted. Never sent.</div>
            </div>
          ) : (
            <>
              {t >= at(s, 2) - 0.2 && (
                <Msg you f={f * (mobile ? 0.9 : 0.95)}>
                  {typed(request, t, at(s, 2), at(s, 2) + 6)}
                  {t >= at(s, 3) - 0.1 && (
                    <div style={{ marginTop: 10, background: "#ffffff22", borderRadius: 12, padding: "8px 12px", fontSize: 24 * f, ...pop(t, at(s, 3)) }}>
                      Member 1 · 000 000 0001<br />Member 2 · 000 000 0002<br />Member 1 · 000 000 0001
                    </div>
                  )}
                </Msg>
              )}
              {t >= at(s, 4) - 0.2 && (
                <Msg f={f * 0.95}>
                  <span style={{ opacity: ramp(t, at(s, 4) - 0.2, at(s, 4) + 0.4) }}>
                    1. Select the columns with your list.<br />2. Use the “Remove duplicates” option.<br />3. Check the rows it removes before saving.
                  </span>
                </Msg>
              )}
            </>
          )}
        </ChatWindow>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 18 }}>
          {t >= at(s, 1) - 0.2 && <div style={pop(t, at(s, 1))}><Kicker size={26 * f} color={violet}>A new request, together</Kicker></div>}
          {t >= at(s, 3) - 0.2 && <div style={pop(t, at(s, 3))}><Kicker size={26 * f}>Made-up rows show the problem</Kicker></div>}
          {t >= at(s, 5) - 0.2 && <div style={pop(t, at(s, 5))}><Kicker size={26 * f} color={ink}>✓ Steps followed in the centre’s spreadsheet</Kicker></div>}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 7. The privacy settings */
function Toggle({ on, f }: { on: number; f: number }) {
  return (
    <span style={{ width: 84 * f, height: 46 * f, borderRadius: 999, background: on > 0.5 ? teal : "#c9c3e8", position: "relative", flexShrink: 0, display: "inline-block" }}>
      <span style={{ position: "absolute", top: 5 * f, left: (5 + on * 38) * f, width: 36 * f, height: 36 * f, borderRadius: 999, background: "#fff" }} />
    </span>
  );
}
function Settings({ t, mobile }: P) {
  const s = "settings";
  const f = mobile ? 0.86 : 1;
  const training = 1 - ramp(t, at(s, 1) + 1.2, at(s, 1) + 1.6);
  const temporary = ramp(t, at(s, 2) + 0.4, at(s, 2) + 0.8);
  const row: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, padding: "18px 0", borderBottom: "2px solid #eceaf3" };
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <Card style={pop(t, at(s, 0))}>
          <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>⚙️ Settings · Privacy (example)</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ ...row, ...pop(t, at(s, 1)) }}>
              <span style={{ fontSize: 32 * f, fontWeight: 800 }}>Use my chats to improve the tool</span>
              <Toggle on={training} f={f} />
            </div>
          )}
          {t >= at(s, 2) - 0.2 && (
            <div style={{ ...row, borderBottom: "none", ...pop(t, at(s, 2)) }}>
              <span style={{ fontSize: 32 * f, fontWeight: 800 }}>Temporary chat</span>
              <Toggle on={temporary} f={f} />
            </div>
          )}
        </Card>
        {t >= at(s, 3) - 0.2 && (
          <>
            <div style={{ marginTop: 22, ...pop(t, at(s, 3)) }}><Kicker size={28 * f} color={muted}>The options vary from tool to tool</Kicker></div>
            <Card style={{ marginTop: 16, background: "#fff4e0", ...pop(t, at(s, 3) + 1.8) }}>
              <div style={{ fontSize: 32 * f, fontWeight: 800 }}>Out of your history ≠ nothing stored</div>
            </Card>
          </>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 8. Before you paste */
function Before({ t, mobile }: P) {
  const s = "before";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 44 * f, fontWeight: 900, ...pop(t, at(s, 0)) }}>Before you paste, check what’s in the message</div>
        {t >= at(s, 1) - 0.2 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginTop: 20 }}>
            {[["✉️", "Complaint email"], ["📄", "CV"], ["🖼️", "Screenshot"]].map(([icon, x], i) => (
              <Card key={x} style={{ textAlign: "center", padding: 18, ...pop(t, at(s, 1) + i * 0.7) }}>
                <div style={{ fontSize: 44 * f }}>{icon}</div>
                <div style={{ fontSize: 26 * f, fontWeight: 800 }}>{x}</div>
              </Card>
            ))}
          </div>
        )}
        {t >= at(s, 2) - 0.2 && (
          <Card style={{ marginTop: 18, background: "#fde7e2", ...pop(t, at(s, 2)) }}>
            <div style={{ fontSize: 24 * f, color: red, fontWeight: 800 }}>Keep out</div>
            <div style={{ fontSize: 32 * f, fontWeight: 800, marginTop: 6 }}>🔑 Passwords · 🏦 Bank codes · 💳 Card details</div>
          </Card>
        )}
        {t >= at(s, 3) - 0.2 && (
          <Card style={{ marginTop: 16, background: mint, ...pop(t, at(s, 3)) }}>
            <div style={{ fontSize: 24 * f, color: teal, fontWeight: 800 }}>Private information from work</div>
            <div style={{ fontSize: 32 * f, fontWeight: 800, marginTop: 6 }}>✓ Check which tools your workplace allows</div>
          </Card>
        )}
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
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Think of something you might ask AI to help with.</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 36 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>Could you explain the problem using made-up details instead?</div>
          )}
        </Card>
        {t >= at(s, 1) + 1 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["Member 1", "Customer A", "000 000 0001"].map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1) + 1.2 + i * 0.5) }}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function TheVolunteerList({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/the-volunteer-list/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "word" && <Word {...local} />}
        {scene.id === "spreadsheet" && <Spreadsheet {...local} />}
        {scene.id === "paste" && <Paste {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="What should Grace do before she sends it?" />}
        {scene.id === "stop" && <Stop {...local} />}
        {scene.id === "rewrite" && <Rewrite {...local} />}
        {scene.id === "settings" && <Settings {...local} />}
        {scene.id === "before" && <Before {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
