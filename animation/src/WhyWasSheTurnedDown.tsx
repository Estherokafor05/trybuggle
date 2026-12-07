import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/why-was-she-turned-down/narration.json";
import { Bubble, ChoiceScreen, MayaIn } from "./chatKit";
import { Card, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, type Look } from "./Person";

// Episode 4.2: Why Was She Turned Down? The lender is unnamed and generic, and
// the film never says why Lena was refused: bias is one possibility among several.
const at = cueStart(narration);
const lena: Look = {
  skin: "#d6a07c",
  shade: "#bb8562",
  hair: "#7a3f22",
  hairStyle: "bun",
  top: "#ffffff",
  jacket: "#d9822b",
  jacketLine: "#b96b1f",
  trousers: "#33405a",
};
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
const lenaColour = "#d9822b";
const samColour = "#2f5d8f";
const mayaColour = violet;

function Figure({ look, t, mobile, mood = "calm", hold = 0 }: P & { look: Look; mood?: "calm" | "thinking" | "smile"; hold?: number }) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={look} time={t} mood={mood} hold={hold} />
    </div>
  );
}
function Line({ t, start, children, f, colour = ink, size = 32 }: { t: number; start: number; children: React.ReactNode; f: number; colour?: string; size?: number }) {
  return t >= start - 0.2 ? <div style={{ fontSize: size * f, fontWeight: 800, color: colour, marginTop: 16, ...pop(t, start) }}>{children}</div> : null;
}

/* 1. Turned down */
function Folder({ t, mobile }: P) {
  const s = "folder";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 6) - 0.1) {
    return (
      <>
        <Office tone="#f6efe6" />
        <Figure look={lena} t={t} mobile={mobile} mood={t >= at(s, 3) ? "thinking" : "calm"} />
        <div style={beside(mobile)}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <div style={pop(t, at(s, 0))}><Kicker size={30 * f}>Tuesday · 📁 Lena’s folder</Kicker></div>
            {t >= at(s, 1) - 0.2 && <div style={pop(t, at(s, 1))}><Kicker size={30 * f} color={lenaColour}>🧁 Lena · small catering business</Kicker></div>}
          </div>
          {t >= at(s, 2) - 0.2 && <Line t={t} start={at(s, 2)} f={f} colour={muted} size={28}>The cakes at the centre? Probably hers.</Line>}
          {t >= at(s, 3) - 0.2 && <Bubble t={t} start={at(s, 3)} who="Lena" colour={lenaColour} f={f}>I applied for a loan for a bigger oven. They turned me down almost immediately.</Bubble>}
          {t >= at(s, 4) - 0.2 && <Bubble t={t} start={at(s, 4)} who="Maya" colour={mayaColour} f={f} right>Did they explain?</Bubble>}
        </div>
      </>
    );
  }
  return (
    <>
      <Office tone="#f6efe6" />
      <MayaIn t={t} mobile={mobile} />
      <div style={beside(mobile)}>
        <Card style={{ maxWidth: 760, ...pop(t, at(s, 5) - 0.6) }}>
          <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>Loan application · Decision</div>
          <div style={{ fontSize: 38 * f, fontWeight: 900, color: red, marginTop: 8 }}>Not approved</div>
          <div style={{ fontSize: 28 * f, fontWeight: 700, marginTop: 10 }}>Your application did not meet our criteria.</div>
          <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700, marginTop: 12 }}>⚙️ Assessed by an automated system</div>
        </Card>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
          {t >= at(s, 7) - 0.2 && <div style={pop(t, at(s, 7))}><Kicker size={26 * f} color={teal}>✓ Regular customers</Kicker></div>}
          {t >= at(s, 7) + 1 && <div style={pop(t, at(s, 7) + 1.2)}><Kicker size={26 * f} color={teal}>✓ Growing business</Kicker></div>}
        </div>
        {t >= at(s, 8) - 0.2 && (
          <Card style={{ marginTop: 20, background: lavender, padding: 24, ...pop(t, at(s, 8)) }}>
            <div style={{ fontSize: 32 * f, fontWeight: 800 }}>❓ What information did the system use?</div>
          </Card>
        )}
      </div>
    </>
  );
}

/* 3. Trained on past loans */
function Model({ t, mobile }: P) {
  const s = "model";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    return (
      <>
        <Office />
        <Figure look={sam} t={t} mobile={mobile} mood="calm" />
        <div style={beside(mobile)}>
          <Bubble t={t} start={at(s, 0)} who="Maya" colour={mayaColour} f={f}>How could a system decide so quickly?</Bubble>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f} right>It might use a model trained on past loan records.</Bubble>}
          {t >= at(s, 1) + 2.5 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginTop: 20 }}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} style={{ background: paper, borderRadius: 14, padding: "10px 14px", fontSize: 20 * f, fontWeight: 700, boxShadow: "0 8px 20px #17243c14", ...pop(t, at(s, 1) + 2.7 + i * 0.25) }}>
                  📄 Application<br /><span style={{ color: i % 3 === 2 ? red : teal }}>{i % 3 === 2 ? "Not repaid" : "Repaid"}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    );
  }
  const shops = 9;
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: mobile ? "wrap" : "nowrap", ...pop(t, at(s, 2)) }}>
          <Card style={{ flex: 1, padding: 22, textAlign: "center" }}>
            <div style={{ fontSize: 40 * f }}>🗂️</div>
            <div style={{ fontSize: 26 * f, fontWeight: 800 }}>Past loan records</div>
          </Card>
          <div style={{ fontSize: 48 * f, color: violet, fontWeight: 900 }}>→</div>
          <Card style={{ flex: 1, padding: 22, textAlign: "center", background: lavender }}>
            <div style={{ fontSize: 40 * f }}>🧠</div>
            <div style={{ fontSize: 26 * f, fontWeight: 800 }}>Model finds patterns</div>
          </Card>
          <div style={{ fontSize: 48 * f, color: violet, fontWeight: 900 }}>→</div>
          <Card style={{ flex: 1, padding: 22, textAlign: "center" }}>
            <div style={{ fontSize: 40 * f }}>📈</div>
            <div style={{ fontSize: 26 * f, fontWeight: 800 }}>Predicts: will a new loan be repaid?</div>
          </Card>
        </div>
        {t >= at(s, 3) - 0.2 && <Line t={t} start={at(s, 3)} f={f} colour={violet}>The examples, and the information people choose, matter.</Line>}
        {t >= at(s, 4) - 0.2 && (
          <Card style={{ marginTop: 18, padding: 24, ...pop(t, at(s, 4)) }}>
            <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>Imagine the examples it learned from</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}>
              {Array.from({ length: shops }, (_, i) => (
                <span key={i} style={{ fontSize: 40 * f, ...pop(t, at(s, 4) + 0.5 + i * 0.15) }}>🏬</span>
              ))}
              <span style={{ fontSize: 40 * f, ...pop(t, at(s, 4) + 2.2) }}>🏠</span>
            </div>
            <div style={{ fontSize: 26 * f, fontWeight: 800, marginTop: 10, ...pop(t, at(s, 4) + 2.4) }}>Mostly businesses with shops. Very few run from a home kitchen.</div>
            {t >= at(s, 4) + 6.5 && <div style={{ fontSize: 26 * f, fontWeight: 800, color: red, marginTop: 10, ...pop(t, at(s, 4) + 6.8) }}>It might handle businesses like Lena’s less reliably.</div>}
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 4. Many possible reasons */
function Reasons({ t, mobile }: P) {
  const s = "reasons";
  const f = mobile ? 0.86 : 1;
  const r0 = at(s, 2);
  const reasons = [
    { icon: "🕳️", text: "Missing information", on: r0 + 0.6 },
    { icon: "✏️", text: "An error in her records", on: r0 + 2.4 },
    { icon: "📏", text: "A lending rule", on: r0 + 4.2 },
    { icon: "💬", text: "A genuine concern about repayments", on: r0 + 5.4 },
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={30 * f} color={muted}>One possible problem</Kicker></div>
        {t >= at(s, 1) - 0.2 && <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 20, ...pop(t, at(s, 1)) }}>It doesn’t tell us why Lena was rejected.</div>}
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(2, 1fr)", gap: 14, marginTop: 24 }}>
          {reasons.map((r) =>
            t >= r.on - 0.2 ? (
              <Card key={r.text} style={{ display: "flex", alignItems: "center", gap: 16, padding: 22, ...pop(t, r.on) }}>
                <span style={{ fontSize: 40 * f }}>{r.icon}</span>
                <span style={{ fontSize: 30 * f, fontWeight: 800 }}>{r.text}</span>
              </Card>
            ) : null,
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 5. Bias */
function Bias({ t, mobile }: P) {
  const s = "bias";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 4) - 0.1) {
    const sources = [
      { icon: "🧩", text: "Gaps in the examples", on: at(s, 2) },
      { icon: "🕰️", text: "Unfair patterns in the past", on: at(s, 3) },
      { icon: "🔍", text: "Information that gives a misleading picture", on: at(s, 3) + 3 },
    ];
    return (
      <AbsoluteFill style={{ background: "#f6f1e6" }}>
        <div style={stage(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f} color={violet}>There could also be bias</Kicker></div>
          {t >= at(s, 1) - 0.2 && (
            <Card style={{ marginTop: 22, ...pop(t, at(s, 1)) }}>
              <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>Bias can mean</div>
              <div style={{ fontSize: 36 * f, fontWeight: 900, marginTop: 6 }}>a system repeatedly puts some people at an unfair disadvantage.</div>
            </Card>
          )}
          <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 20 }}>
            {sources.map((x) =>
              t >= x.on - 0.2 ? (
                <Card key={x.text} style={{ padding: 22, background: blush, ...pop(t, x.on) }}>
                  <div style={{ fontSize: 40 * f }}>{x.icon}</div>
                  <div style={{ fontSize: 28 * f, fontWeight: 800, marginTop: 6 }}>{x.text}</div>
                </Card>
              ) : null,
            )}
          </div>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 34 * f, fontWeight: 900, ...pop(t, at(s, 4)) }}>Judging success mainly by the size of the premises?</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 22 }}>
          <Card style={{ padding: 24, textAlign: "center", ...pop(t, at(s, 5)) }}>
            <div style={{ fontSize: 56 * f }}>🏠</div>
            <div style={{ fontSize: 26 * f, fontWeight: 800 }}>Small home kitchen</div>
            <div style={{ fontSize: 30 * f, marginTop: 8 }}>😊😊😊😊</div>
            <div style={{ fontSize: 22 * f, color: teal, fontWeight: 800 }}>Plenty of happy customers</div>
          </Card>
          <Card style={{ padding: 24, textAlign: "center", ...pop(t, at(s, 5) + 2.6) }}>
            <div style={{ fontSize: 80 * f, lineHeight: 1 }}>🏬</div>
            <div style={{ fontSize: 26 * f, fontWeight: 800 }}>Large shop</div>
            <div style={{ fontSize: 30 * f, marginTop: 8 }}>📉</div>
            <div style={{ fontSize: 22 * f, color: red, fontWeight: 800 }}>Struggling</div>
          </Card>
        </div>
        {t >= at(s, 6) - 0.2 && (
          <Card style={{ marginTop: 18, background: "#fff4e0", padding: 24, ...pop(t, at(s, 6)) }}>
            <div style={{ fontSize: 30 * f, fontWeight: 800 }}>📏 Easy to measure ≠ the right picture</div>
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 6. Who does it get wrong? */
function Wrong({ t, mobile }: P) {
  const s = "wrong";
  const f = mobile ? 0.86 : 1;
  const bar = (label: string, pct: number, colour: string, on: number) => (
    <div style={{ marginTop: 16, ...pop(t, on) }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26 * f, fontWeight: 800 }}>
        <span>{label}</span>
        <span style={{ color: colour }}>{pct === 5 ? "Few mistakes" : "Far more mistakes"}</span>
      </div>
      <div style={{ height: 34 * f, background: "#eceaf3", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
        <div style={{ width: `${pct * 2 * ramp(t, on, on + 0.8)}%`, height: "100%", background: colour, borderRadius: 999 }} />
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <Bubble t={t} start={at(s, 0)} who="Maya" colour={mayaColour} f={f}>So testing means more than counting how often it gets things right?</Bubble>
        {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f} right>Yes. Ask who it gets things wrong for.</Bubble>}
        {t >= at(s, 2) - 0.2 && (
          <Card style={{ marginTop: 22, ...pop(t, at(s, 2)) }}>
            <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>Mistakes, by group (example)</div>
            {bar("Overall", 5, teal, at(s, 2) + 0.6)}
            {bar("A smaller group", 30, red, at(s, 2) + 2.6)}
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 7. Lena asks */
function Ask({ t, mobile }: P) {
  const s = "ask";
  const f = mobile ? 0.86 : 1;
  const q0 = at(s, 1);
  const qs = [
    { text: "Please explain the main reasons for the decision.", on: q0 },
    { text: "Can I check the information you used?", on: q0 + 2.8 },
    { text: "Is there a review process?", on: q0 + 5.0 },
  ];
  return (
    <>
      <Office tone="#f6efe6" />
      <Figure look={lena} t={t} mobile={mobile} mood={t >= at(s, 4) ? "smile" : "calm"} />
      <div style={beside(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={30 * f} color={lenaColour}>✉️ Lena contacts the lender</Kicker></div>
        <Card style={{ marginTop: 20, padding: 26, ...pop(t, q0 - 0.3) }}>
          {qs.map((q, i) =>
            t >= q.on - 0.2 ? (
              <div key={q.text} style={{ display: "flex", gap: 14, alignItems: "flex-start", marginTop: i ? 14 : 0, fontSize: 30 * f, fontWeight: 800, ...pop(t, q.on) }}>
                <span style={{ display: "inline-grid", placeItems: "center", width: 40 * f, height: 40 * f, borderRadius: 999, background: violet, color: "#fff", fontSize: 22 * f, flexShrink: 0 }}>{i + 1}</span>
                {q.text}
              </div>
            ) : null,
          )}
        </Card>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 18 }}>
          {t >= at(s, 2) - 0.2 && <div style={pop(t, at(s, 2))}><Kicker size={26 * f} color={teal}>📁 Accounts and recent orders</Kicker></div>}
          {t >= at(s, 3) - 0.2 && <div style={pop(t, at(s, 3))}><Kicker size={26 * f} color={muted}>Outcome: not known yet</Kicker></div>}
        </div>
        {t >= at(s, 4) - 0.2 && (
          <Card style={{ marginTop: 18, background: mint, padding: 24, ...pop(t, at(s, 4)) }}>
            <div style={{ fontSize: 30 * f, fontWeight: 800 }}>“The system decided” isn’t the whole explanation.</div>
          </Card>
        )}
      </div>
    </>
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
          <div style={{ fontSize: 40 * f, fontWeight: 900, marginTop: 8 }}>Think about an application for a job, a loan or a place on a course.</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 34 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>If a computer helped turn you down, what would you want the organisation to explain?</div>
          )}
        </Card>
        {t >= at(s, 0) + 2.5 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["💼 A job", "🏦 A loan", "🎓 A course"].map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 0) + 2.7 + i * 0.5) }}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function WhyWasSheTurnedDown({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/why-was-she-turned-down/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "folder" && <Folder {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="Does an automated decision tell us that Lena’s application was assessed fairly?" />}
        {scene.id === "model" && <Model {...local} />}
        {scene.id === "reasons" && <Reasons {...local} />}
        {scene.id === "bias" && <Bias {...local} />}
        {scene.id === "wrong" && <Wrong {...local} />}
        {scene.id === "ask" && <Ask {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
