import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/the-summer-flyer/narration.json";
import { Bubble, ChoiceScreen, MayaIn, typed } from "./chatKit";
import { Card, Check, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, amina } from "./Person";

// Episode 3.5: The Summer Flyer. Every person on screen is an original flat
// drawing. The "photos" are drawn too; none shows a real person.
const at = cueStart(narration);
const rosaColour = "#e8a33d";
const aminaColour = "#b8476a";
const volunteerColour = teal;

/* ---------- Small flat people for pictures ---------- */
type Fig = {
  x: number;
  skin: string;
  hair: string;
  top: string;
  kid?: boolean;
  grey?: boolean;
  scarf?: string;
  cane?: boolean;
  chair?: boolean;
};
function Person2({ x, skin, hair, top, kid, grey, scarf, cane, chair }: Fig) {
  const s = kid ? 0.66 : 1;
  const ground = 132;
  if (chair) {
    return (
      <g>
        <circle cx={x + 4} cy={ground - 14} r={16} fill="none" stroke="#3a3f55" strokeWidth={4} />
        <path d={`M${x - 14} ${ground - 72}v42h30`} stroke="#3a3f55" strokeWidth={4} fill="none" strokeLinecap="round" />
        <rect x={x - 11} y={ground - 66} width={22} height={34} rx={9} fill={top} />
        <path d={`M${x + 4} ${ground - 34}h14v20`} stroke="#2f3550" strokeWidth={7} fill="none" strokeLinecap="round" />
        <circle cx={x} cy={ground - 78} r={10} fill={skin} />
        <path d={`M${x - 10} ${ground - 80}q10-14 20 0`} fill={grey ? "#d8d8de" : hair} />
      </g>
    );
  }
  const head = ground - 70 * s;
  return (
    <g>
      <rect x={x - 6 * s} y={ground - 26 * s} width={5 * s} height={26 * s} rx={2} fill="#2f3550" />
      <rect x={x + 1 * s} y={ground - 26 * s} width={5 * s} height={26 * s} rx={2} fill="#2f3550" />
      <rect x={x - 11 * s} y={ground - 56 * s} width={22 * s} height={32 * s} rx={9 * s} fill={top} />
      {scarf && <path d={`M${x - 13 * s} ${head + 16 * s}Q${x - 15 * s} ${head - 14 * s} ${x} ${head - 14 * s}Q${x + 15 * s} ${head - 14 * s} ${x + 13 * s} ${head + 16 * s}Z`} fill={scarf} />}
      <circle cx={x} cy={scarf ? head + 2 : head} r={(scarf ? 7.5 : 10) * s} fill={skin} />
      {!scarf && <path d={`M${x - 10 * s} ${head - 1}q10-15 20 0`} fill={grey ? "#d8d8de" : hair} />}
      {cane && <path d={`M${x + 14} ${ground - 30}v30`} stroke="#7a5a3a" strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
}
type Pic = { bg: string; prop: "ball" | "paint" | "table" | "kite" | "books"; people: Fig[] };
function Picture({ pic, style }: { pic: Pic; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 200 150" style={{ width: "100%", display: "block", borderRadius: 14, ...style }} aria-hidden="true">
      <rect width="200" height="150" fill={pic.bg} />
      <rect y="124" width="200" height="26" fill="#ffffff" opacity=".55" />
      {pic.prop === "ball" && <circle cx="176" cy="124" r="9" fill="#e8a33d" />}
      {pic.prop === "kite" && <path d="M30 18l14 14-14 14-14-14z" fill="#e8a33d" />}
      {pic.prop === "paint" && <rect x="160" y="70" width="30" height="40" rx="3" fill="#fff" stroke="#7155d9" strokeWidth="3" />}
      {pic.prop === "table" && <rect x="70" y="104" width="64" height="8" rx="3" fill="#a0724d" />}
      {pic.prop === "books" && <rect x="164" y="96" width="26" height="12" rx="2" fill="#087f72" />}
      {pic.people.map((p, i) => (
        <Person2 key={i} {...p} />
      ))}
    </svg>
  );
}
// The same young family, four times.
const sameSkin = "#f0c8a6";
const family = (top1: string, top2: string): Fig[] => [
  { x: 40, skin: sameSkin, hair: "#7a5230", top: top1 },
  { x: 74, skin: sameSkin, hair: "#5b3a22", top: top2 },
  { x: 108, skin: sameSkin, hair: "#7a5230", top: "#e8a33d", kid: true },
  { x: 134, skin: sameSkin, hair: "#5b3a22", top: "#7155d9", kid: true },
];
const samePics: Pic[] = [
  { bg: "#cfe8f6", prop: "ball", people: family("#087f72", "#b8476a") },
  { bg: "#fde7c8", prop: "kite", people: family("#b8476a", "#2f6f8f") },
  { bg: "#e3f3ee", prop: "paint", people: family("#2f6f8f", "#e8a33d") },
  { bg: "#efeafc", prop: "ball", people: family("#087f72", "#e8a33d") },
];
// After Maya describes the people she means.
const variedPics: Pic[] = [
  { bg: "#fde7c8", prop: "paint", people: [{ x: 70, skin: "#6e4330", hair: "#1c1513", top: "#b8476a", grey: true }, { x: 110, skin: "#6e4330", hair: "#1c1513", top: "#e8a33d", kid: true }] },
  { bg: "#e3f3ee", prop: "table", people: [{ x: 60, skin: "#b97554", hair: "#2a1a12", top: "#2f6f8f", chair: true }, { x: 140, skin: "#f1c9a5", hair: "#c58a3a", top: "#087f72" }] },
  { bg: "#cfe8f6", prop: "books", people: [{ x: 50, skin: "#e3b48c", hair: "#333", top: "#7155d9", grey: true, cane: true }, { x: 95, skin: "#8a5a3c", hair: "#1d1715", top: "#e9f4f1" }, { x: 128, skin: "#8a5a3c", hair: "#1d1715", top: "#e8a33d", kid: true }] },
  { bg: "#efeafc", prop: "kite", people: [{ x: 55, skin: "#c98f6b", hair: "#3a2418", top: "#087f72", scarf: "#7155d9" }, { x: 92, skin: "#c98f6b", hair: "#3a2418", top: "#b8476a", kid: true }, { x: 118, skin: "#c98f6b", hair: "#3a2418", top: "#2f6f8f", kid: true }] },
];

/** A generic AI image tool window. */
function ImageTool({ f, prompt, children }: { f: number; prompt: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", border: `4px solid ${ink}`, borderRadius: 30, overflow: "hidden", boxShadow: "0 20px 50px #17243c26" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 22px", background: "#f3f1fb", borderBottom: "2px solid #e2ddf5" }}>
        <span style={{ display: "inline-grid", placeItems: "center", width: 40, height: 40, borderRadius: 999, background: violet, color: "#fff", fontWeight: 900, fontSize: 18 }}>AI</span>
        <span style={{ fontSize: 28 * f, fontWeight: 800 }}>AI image tool</span>
      </div>
      <div style={{ padding: 22 }}>
        <div style={{ border: "2px solid #d9d6e4", borderRadius: 20, padding: "12px 20px", fontSize: 26 * f, minHeight: 34 * f, lineHeight: 1.35 }}>{prompt}</div>
        {children}
      </div>
    </div>
  );
}
function Grid({ t, pics, start, mobile, ring, ticks }: { t: number; pics: Pic[]; start: number; mobile: boolean; ring?: number; ticks?: number }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: mobile ? 8 : 14, marginTop: 18 }}>
      {pics.map((p, i) => (
        <div key={i} style={{ position: "relative", ...pop(t, start + i * 0.35) }}>
          <Picture pic={p} style={{ outline: ring !== undefined && t >= ring + i * 0.3 ? `5px solid ${red}` : "none" }} />
          {ticks !== undefined && t >= ticks + i * 0.3 && (
            <span style={{ position: "absolute", right: 8, top: 8, ...pop(t, ticks + i * 0.3) }}>
              <Check on size={40} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/* 1. The summer flyer */
function Flyer({ t, mobile }: P) {
  const s = "flyer";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    return (
      <>
        <Office />
        <MayaIn t={t} mobile={mobile} />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={32 * f}>Friday</Kicker></div>
          <Bubble t={t} start={at(s, 0) + 1.4} who="Rosa" colour={rosaColour} f={f}>One more job for you, Maya.</Bubble>
          {t >= at(s, 1) - 0.2 && (
            <Card style={{ marginTop: 22, ...pop(t, at(s, 1)) }}>
              <div style={{ fontSize: 36 * f, fontWeight: 800 }}>☀️ A flyer for the centre’s summer programme</div>
            </Card>
          )}
        </div>
      </>
    );
  }
  const prompt = "families enjoying activities at a community centre";
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <ImageTool f={f} prompt={typed(prompt, t, at(s, 2) + 0.8, at(s, 2) + 4.5)}>
          {t >= at(s, 3) - 0.2 && <Grid t={t} pics={samePics} start={at(s, 3)} mobile={mobile} />}
        </ImageTool>
        {t >= at(s, 3) + 1.8 && <div style={{ marginTop: 18, ...pop(t, at(s, 3) + 2) }}><Kicker size={26 * f} color={teal}>Colourful and cheerful</Kicker></div>}
      </div>
    </AbsoluteFill>
  );
}

/* 2. Where is everyone? */
function Hall({ t, mobile, f }: P & { f: number }) {
  const s = "same";
  const groups = [
    { on: at(s, 4), label: "A grandmother collecting her grandson", people: [{ x: 70, skin: "#8a5a3c", hair: "#1d1715", top: "#b8476a", grey: true }, { x: 104, skin: "#8a5a3c", hair: "#1d1715", top: "#e8a33d", kid: true }] as Fig[], extra: null },
    { on: at(s, 5), label: "An older member setting up a table", people: [{ x: 80, skin: "#f1c9a5", hair: "#333", top: "#2f6f8f", grey: true }] as Fig[], extra: "table" },
    { on: at(s, 6), label: "A wheelchair user chatting with a volunteer", people: [{ x: 70, skin: "#c98f6b", hair: "#2a1a12", top: "#7155d9", chair: true }, { x: 130, skin: "#6e4330", hair: "#1c1513", top: "#087f72" }] as Fig[], extra: "lanyard" },
  ];
  return (
    <div style={{ background: "#9fb7c9", borderRadius: 28, padding: 14, boxShadow: "0 18px 45px #17243c22", ...pop(t, at(s, 3)) }}>
      <div style={{ background: "#fdf6e8", borderRadius: 18, padding: 14, display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 12 }}>
        {groups.map((g) =>
          t >= g.on - 0.2 ? (
            <div key={g.label} style={pop(t, g.on)}>
              <svg viewBox="0 0 200 150" style={{ width: "100%", display: mobile ? "none" : "block" }} aria-hidden="true">
                <rect width="200" height="150" fill="#f6ead2" />
                <rect y="124" width="200" height="26" fill="#d9c3a0" />
                {g.extra === "table" && <rect x="96" y="100" width="80" height="8" rx="3" fill="#a0724d" />}
                {g.people.map((p, i) => (
                  <Person2 key={i} {...p} />
                ))}
              </svg>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8 }}>
                {mobile && (
                  <svg viewBox="0 0 200 150" style={{ width: 150, flexShrink: 0 }} aria-hidden="true">
                    <rect width="200" height="150" fill="#f6ead2" />
                    <rect y="124" width="200" height="26" fill="#d9c3a0" />
                    {g.extra === "table" && <rect x="96" y="100" width="80" height="8" rx="3" fill="#a0724d" />}
                    {g.people.map((p, i) => (
                      <Person2 key={i} {...p} />
                    ))}
                  </svg>
                )}
                <span style={{ fontSize: 24 * f, fontWeight: 800 }}>{g.label}</span>
              </div>
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}
function Same({ t, mobile }: P) {
  const s = "same";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#f3f0fa" }}>
        <div style={stage(mobile)}>
          <ImageTool f={f} prompt="families enjoying activities at a community centre">
            <Grid t={t} pics={samePics} start={-5} mobile={mobile} ring={at(s, 1)} />
          </ImageTool>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 18 }}>
            {t >= at(s, 1) - 0.2 && <div style={pop(t, at(s, 1))}><Kicker size={26 * f} color={red}>Almost the same family</Kicker></div>}
            {["Two young parents", "Two children", "Similar skin tones"].map((x, i) =>
              t >= at(s, 2) + i * 1.2 - 0.2 ? (
                <div key={x} style={pop(t, at(s, 2) + i * 1.2)}><Kicker size={26 * f} color={ink}>{x}</Kicker></div>
              ) : null,
            )}
          </div>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#eef2f8" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 3))}><Kicker size={30 * f} color={teal}>Through the office window: the hall</Kicker></div>
        <div style={{ marginTop: 18 }}>
          <Hall t={t} mobile={mobile} f={f} />
        </div>
        {t >= at(s, 7) - 0.2 && <Bubble t={t} start={at(s, 7)} who="Maya" colour={violet} f={f}>Where is everyone?</Bubble>}
      </div>
    </AbsoluteFill>
  );
}

/* 4. Patterns from examples */
function AminaIn({ t, mobile }: P) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={amina} time={t} mood="smile" />
    </div>
  );
}
function Patterns({ t, mobile }: P) {
  const s = "patterns";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    return (
      <>
        <Office tone="#f6eef2" />
        <AminaIn t={t} mobile={mobile} />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f} color={aminaColour}>Amina, who works in HR</Kicker></div>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Maya" colour={violet} f={f} right>I asked for families. Why does it keep showing me the same kind?</Bubble>}
          {t >= at(s, 2) - 0.2 && <Bubble t={t} start={at(s, 2)} who="Amina" colour={aminaColour} f={f}>AI learns patterns from examples. It can keep repeating some patterns and leave other people out.</Bubble>}
        </div>
      </>
    );
  }
  const examples = [
    { on: at(s, 5), ask: "A story about a nurse", gets: "The nurse is a woman, again and again" },
    { on: at(s, 6), ask: "A manager", gets: "It keeps choosing a man" },
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 44 * f, fontWeight: 900, ...pop(t, at(s, 3)) }}>This is one way bias can show up</div>
        {t >= at(s, 4) - 0.2 && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
            <div style={pop(t, at(s, 4) + 0.6)}><Kicker size={28 * f} color={violet}>🖼️ In pictures</Kicker></div>
            <div style={pop(t, at(s, 4) + 1.6)}><Kicker size={28 * f} color={violet}>✍️ In writing</Kicker></div>
          </div>
        )}
        {examples.map((x) =>
          t >= x.on - 0.2 ? (
            <Card key={x.ask} style={{ marginTop: 18, display: "flex", flexDirection: mobile ? "column" : "row", alignItems: mobile ? "flex-start" : "center", gap: mobile ? 8 : 24, padding: 24, ...pop(t, x.on) }}>
              <span style={{ fontSize: 30 * f, fontWeight: 800, minWidth: mobile ? 0 : 420 }}>You ask for: {x.ask}</span>
              <span style={{ fontSize: 30 * f, fontWeight: 800, color: red }}>→ {x.gets}</span>
            </Card>
          ) : null,
        )}
        {t >= at(s, 7) - 0.2 && (
          <Card style={{ marginTop: 18, background: mint, ...pop(t, at(s, 7)) }}>
            <div style={{ fontSize: 32 * f, fontWeight: 800 }}>🔍 Those patterns can slip into what you make unless you look for them</div>
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 5 and 6. The flyer */
function FlyerSheet({ t, mobile, f, ring, note }: P & { f: number; ring?: number; note?: number }) {
  const photos: Pic[] = [
    { bg: "#f6ead2", prop: "table", people: [{ x: 55, skin: "#8a5a3c", hair: "#1d1715", top: "#b8476a", grey: true }, { x: 150, skin: "#f1c9a5", hair: "#c58a3a", top: "#087f72" }] },
    { bg: "#e7ecf5", prop: "books", people: [{ x: 70, skin: "#c98f6b", hair: "#2a1a12", top: "#7155d9", chair: true }, { x: 130, skin: "#6e4330", hair: "#1c1513", top: "#e8a33d" }] },
    { bg: "#fbe9e4", prop: "ball", people: [{ x: 60, skin: "#b97554", hair: "#21160f", top: "#087f72" }, { x: 95, skin: "#e3b48c", hair: "#333", top: "#2f6f8f", grey: true, cane: true }, { x: 128, skin: "#b97554", hair: "#21160f", top: "#e8a33d", kid: true }] },
  ];
  const showRing = ring !== undefined && t >= ring;
  return (
    <div style={{ background: "#fff", border: `4px solid ${ink}`, borderRadius: 24, padding: 22, boxShadow: "0 20px 50px #17243c26" }}>
      <div style={{ fontSize: 40 * f, fontWeight: 900, color: violet }}>☀️ Summer programme</div>
      <div style={{ fontSize: 24 * f, fontWeight: 700, color: muted }}>At the community centre · Everyone welcome</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: mobile ? 8 : 12, marginTop: 16 }}>
        {photos.map((p, i) => (
          <div key={i} style={{ background: "#fff", padding: 6, borderRadius: 10, boxShadow: "0 6px 16px #17243c22" }}>
            <Picture pic={p} style={{ borderRadius: 6 }} />
            <div style={{ fontSize: 18 * f, fontWeight: 700, color: muted, marginTop: 4 }}>📷 Open-day photo</div>
          </div>
        ))}
        <div style={{ background: "#fff", padding: 6, borderRadius: 10, boxShadow: "0 6px 16px #17243c22", outline: showRing ? `5px solid ${rosaColour}` : "none" }}>
          <Picture pic={variedPics[3]} style={{ borderRadius: 6 }} />
          <div style={{ fontSize: 18 * f, fontWeight: 700, color: muted, marginTop: 4 }}>
            {note !== undefined && t >= note ? <span style={{ background: lavender, color: violet, borderRadius: 6, padding: "1px 6px", ...pop(t, note) }}>Illustration made with AI</span> : "🖌️ Illustration"}
          </div>
        </div>
      </div>
    </div>
  );
}
function Again({ t, mobile }: P) {
  const s = "again";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 4) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#f6f1e6" }}>
        <div style={stage(mobile)}>
          <div style={pop(t, at(s, 4))}><Kicker size={28 * f}>📷 The open-day photos</Kicker></div>
          {t >= at(s, 5) - 0.2 && (
            <div style={{ marginTop: 16, ...pop(t, at(s, 5)) }}>
              <Kicker size={26 * f} color={teal}>✓ With permission from the people pictured</Kicker>
            </div>
          )}
          {t >= at(s, 5) + 2.5 && (
            <div style={{ marginTop: 18, ...pop(t, at(s, 5) + 2.7) }}>
              <FlyerSheet t={t} mobile={mobile} f={f} />
            </div>
          )}
        </div>
      </AbsoluteFill>
    );
  }
  const prompt = "people of different ages, backgrounds and family groups, including people with disabilities, enjoying activities at a community centre";
  const newOne = t >= at(s, 1) - 0.1;
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={28 * f} color={violet}>Maya tries again</Kicker></div>
        <div style={{ marginTop: 16 }}>
          <ImageTool f={f * 0.92} prompt={newOne ? typed(prompt, t, at(s, 1), at(s, 1) + 5) : ""}>
            {t >= at(s, 2) - 0.2 && <Grid t={t} pics={variedPics} start={at(s, 2)} mobile={mobile} ticks={at(s, 3)} />}
          </ImageTool>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
          {t >= at(s, 2) + 0.6 && <div style={pop(t, at(s, 2) + 0.8)}><Kicker size={26 * f} color={teal}>Closer to what she needs</Kicker></div>}
          {t >= at(s, 3) - 0.2 && <div style={pop(t, at(s, 3))}><Kicker size={26 * f} color={ink}>She checks each picture</Kicker></div>}
        </div>
      </div>
    </AbsoluteFill>
  );
}
function Label({ t, mobile }: P) {
  const s = "label";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <FlyerSheet t={t} mobile={mobile} f={f} ring={at(s, 1)} note={at(s, 2) + 2.4} />
        {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Rosa" colour={rosaColour} f={f}>Let’s make clear which one is the illustration.</Bubble>}
        {t >= at(s, 2) - 0.2 && <div style={{ marginTop: 16, ...pop(t, at(s, 2)) }}><Kicker size={26 * f} color={teal}>📋 Following the centre’s rules</Kicker></div>}
      </div>
    </AbsoluteFill>
  );
}

/* 7. The mayor */
function Mayor({ t, mobile }: P) {
  const s = "mayor";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={28 * f} color={volunteerColour}>A volunteer has another idea</Kicker></div>
        {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Volunteer" colour={volunteerColour} f={f}>Could we make a picture of the mayor joining in?</Bubble>}
        {t >= at(s, 2) - 0.2 && <Bubble t={t} start={at(s, 2)} who="Rosa" colour={rosaColour} f={f} right>Has she agreed to come?</Bubble>}
        {t >= at(s, 3) - 0.2 && <Bubble t={t} start={at(s, 3)} who="Volunteer" colour={volunteerColour} f={f}>No, but it would look good.</Bubble>}
        {t >= at(s, 5) - 0.2 && <Bubble t={t} start={at(s, 5)} who="Maya" colour={violet} f={f} right>People would think she’d been here.</Bubble>}
        {t >= at(s, 4) - 0.2 && (
          <div style={{ marginTop: 18, ...pop(t, at(s, 4)) }}>
            <Kicker size={26 * f} color={red}>✗ No picture of the mayor</Kicker>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 8. Before you share it */
function Before({ t, mobile }: P) {
  const s = "before";
  const f = mobile ? 0.86 : 1;
  const qs = ["Who does it include?", "Who does it leave out?", "What might someone believe when they see it?"];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 40 * f, fontWeight: 900, ...pop(t, at(s, 0)) }}>Before you use AI to make something for other people</div>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 18 }}>
          {qs.map((q, i) =>
            t >= at(s, 0) + 3 + i * 1.6 - 0.2 ? (
              <Card key={q} style={{ padding: 20, background: lavender, fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 0) + 3 + i * 1.6) }}>👀 {q}</Card>
            ) : null,
          )}
        </div>
        {t >= at(s, 1) - 0.2 && (
          <Card style={{ marginTop: 16, background: blush, padding: 22, ...pop(t, at(s, 1)) }}>
            <div style={{ fontSize: 30 * f, fontWeight: 800 }}>🤝 Get permission before using someone’s likeness or copying their voice</div>
          </Card>
        )}
        {t >= at(s, 2) - 0.2 && (
          <Card style={{ marginTop: 16, background: mint, padding: 22, ...pop(t, at(s, 2)) }}>
            <div style={{ fontSize: 30 * f, fontWeight: 800 }}>🏷️ Be honest about AI help, and follow the rules for your workplace or course</div>
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 9. Maya's checklist */
function Checklist({ t, mobile }: P) {
  const s = "checklist";
  const f = mobile ? 0.86 : 1;
  const items = ["Keep private details out", "Check urgent requests", "Look into surprising posts", "Check offers before paying", "Look carefully at what AI helps you create"];
  return (
    <>
      <Office tone="#eef6f3" />
      <MayaIn t={t} mobile={mobile} />
      <div style={beside(mobile)}>
        <Card style={pop(t, at(s, 0))}>
          <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>📋 For the centre</div>
          <div style={{ fontSize: 40 * f, fontWeight: 900 }}>Staying safe with AI</div>
          {items.map((x, i) => {
            const on = at(s, i + 1);
            return (
              <div key={x} style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 14, fontSize: 30 * f, fontWeight: 800, opacity: t >= on - 0.2 ? 1 : 0.25 }}>
                <Check on={t >= on} size={42 * f} />
                {x}
              </div>
            );
          })}
        </Card>
      </div>
    </>
  );
}

/* 10. Your turn */
function Turn({ t, mobile }: P) {
  const s = "turn";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <Card style={pop(t, at(s, 0))}>
          <div style={{ fontSize: 26 * f, color: muted, fontWeight: 700 }}>Your turn</div>
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Think of something you might make with AI.</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 36 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>Who needs to feel included, and what would you check before sharing it?</div>
          )}
        </Card>
        {t >= at(s, 0) + 1.8 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["🖼️ A poster", "✉️ A newsletter", "🎂 An invitation"].map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 0) + 2 + i * 0.5) }}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function TheSummerFlyer({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/the-summer-flyer/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "flyer" && <Flyer {...local} />}
        {scene.id === "same" && <Same {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="What should Maya do with the pictures?" />}
        {scene.id === "patterns" && <Patterns {...local} />}
        {scene.id === "again" && <Again {...local} />}
        {scene.id === "label" && <Label {...local} />}
        {scene.id === "mayor" && <Mayor {...local} />}
        {scene.id === "before" && <Before {...local} />}
        {scene.id === "checklist" && <Checklist {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
