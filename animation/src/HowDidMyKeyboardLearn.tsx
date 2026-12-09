import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/how-did-my-keyboard-learn/narration.json";
import { Bubble, ChatWindow, ChoiceScreen, MayaIn, Msg, typed } from "./chatKit";
import { Card, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, type Look } from "./Person";

// Episode 4.1: How Did My Keyboard Learn My Words? Sam, from Module 3, explains
// training, testing and models through Maya's phone keyboard.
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
const samColour = "#2f5d8f";
const mayaColour = violet;

function SamIn({ t, mobile, hold = 0, mood = "calm" }: P & { hold?: number; mood?: "calm" | "thinking" | "smile" }) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={sam} time={t} hold={hold} mood={mood} />
    </div>
  );
}

/** A phone message box with a row of keyboard suggestions and a few keys. */
function Keyboard({ f, to, text, chips, chosen, chipsOn = 1 }: { f: number; to: string; text: string; chips: string[]; chosen?: string; chipsOn?: number }) {
  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  return (
    <div style={{ background: ink, borderRadius: 44, padding: 14, boxShadow: "0 20px 50px #17243c33", maxWidth: 820 }}>
      <div style={{ background: "#fff", borderRadius: 32, overflow: "hidden" }}>
        <div style={{ background: "#f3f1fb", padding: "12px 22px", borderBottom: "2px solid #e2ddf5", fontSize: 26 * f, fontWeight: 800 }}>To: {to}</div>
        <div style={{ padding: "18px 22px", minHeight: 50 * f, fontSize: 34 * f, fontWeight: 700 }}>
          {text}
          <span style={{ display: "inline-block", width: 3, height: 34 * f, background: violet, marginLeft: 3, verticalAlign: "middle" }} />
        </div>
        <div style={{ background: "#e9e7f1", padding: "12px 14px 16px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, opacity: chipsOn }}>
            {chips.map((c) => (
              <span key={c} style={{ textAlign: "center", padding: "10px 6px", borderRadius: 12, fontSize: 28 * f, fontWeight: 800, background: c === chosen ? violet : "#fff", color: c === chosen ? "#fff" : ink }}>
                {c}
              </span>
            ))}
          </div>
          {rows.map((r) => (
            <div key={r} style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 8 }}>
              {r.split("").map((k) => (
                <span key={k} style={{ width: 54 * f, height: 46 * f, borderRadius: 8, background: "#fff", display: "grid", placeItems: "center", fontSize: 20 * f, color: muted, fontWeight: 700 }}>{k}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function Urn({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 100 120" aria-hidden="true">
      <rect x="22" y="18" width="56" height="78" rx="12" fill="#c9cfd9" stroke={ink} strokeWidth="4" />
      <rect x="30" y="8" width="40" height="14" rx="6" fill="#aab2bf" stroke={ink} strokeWidth="4" />
      <path d="M78 60h10v10h-10" fill="none" stroke={ink} strokeWidth="4" />
      <rect x="30" y="96" width="40" height="10" rx="3" fill={ink} />
      <path d="M36 40h28" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

/* 1. How did it know? */
function Course({ t, mobile }: P) {
  const s = "course";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    return (
      <>
        <Office />
        <SamIn t={t} mobile={mobile} mood="smile" />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f}>Saturday afternoon</Kicker></div>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f}>I’ve started a computing course. Two evenings a week.</Bubble>}
          {t >= at(s, 2) - 0.2 && <Bubble t={t} start={at(s, 2)} who="Maya" colour={mayaColour} f={f} right>Then you can explain something.</Bubble>}
        </div>
      </>
    );
  }
  const text = typed("See you at the…", t, at(s, 4), at(s, 4) + 1);
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={{ ...stage(mobile), display: "flex", flexDirection: mobile ? "column" : "row", gap: 30, alignItems: "flex-start" }}>
        <div style={{ flex: mobile ? undefined : "0 0 640px", width: mobile ? "100%" : undefined, ...pop(t, at(s, 3)) }}>
          <Keyboard f={f * 0.9} to="Rosa" text={text} chips={["centre", "weekend", "party"]} chosen={t >= at(s, 5) + 0.6 ? "centre" : undefined} chipsOn={ramp(t, at(s, 5) - 0.2, at(s, 5) + 0.3)} />
        </div>
        <div style={{ flex: 1 }}>
          {t >= at(s, 5) - 0.2 && <div style={pop(t, at(s, 5))}><Kicker size={28 * f} color={violet}>Suggested: “centre”</Kicker></div>}
          {t >= at(s, 6) - 0.2 && <Bubble t={t} start={at(s, 6)} who="Maya" colour={mayaColour} f={f}>That. How did it know?</Bubble>}
          {t >= at(s, 7) - 0.2 && <Bubble t={t} start={at(s, 7)} who="Sam" colour={samColour} f={f} right>It learned patterns from examples.</Bubble>}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 2. Training */
function Training({ t, mobile }: P) {
  const s = "training";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 5) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#f6f1e6" }}>
        <div style={stage(mobile)}>
          <Bubble t={t} start={at(s, 5)} who="Maya" colour={mayaColour} f={f}>So someone taught it every sentence?</Bubble>
          {t >= at(s, 6) - 0.2 && <Bubble t={t} start={at(s, 6)} who="Sam" colour={samColour} f={f} right>They gave it examples to learn patterns from.</Bubble>}
          {t >= at(s, 6) + 2.6 && (
            <Card style={{ marginTop: 26, display: "flex", gap: 18, alignItems: "center", ...pop(t, at(s, 6) + 2.8) }}>
              <span style={{ fontSize: 48 * f }}>✍️</span>
              <span style={{ fontSize: 32 * f, fontWeight: 800 }}>Writing out every possible sentence would take forever</span>
            </Card>
          )}
        </div>
      </AbsoluteFill>
    );
  }
  const loop = ["Predict the next word", "Check against the examples", "Adjust"];
  const active = t >= at(s, 1) ? Math.floor((t - at(s, 1)) / 1.4) % loop.length : -1;
  const examples = ["See you at the centre", "Thanks for the tea", "Bring the kids", "See you at the weekend"];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1.25fr", gap: 24 }}>
          <div style={pop(t, at(s, 0))}>
            <Card style={{ padding: 24, background: lavender }}>
              <div style={{ fontSize: 24 * f, color: muted, fontWeight: 800 }}>📚 Lots of text</div>
              {examples.map((e, i) => (
                <div key={e} style={{ fontSize: 26 * f, fontWeight: 700, marginTop: 10, ...pop(t, at(s, 0) + 1 + i * 0.5) }}>“{e}”</div>
              ))}
            </Card>
            {t >= at(s, 3) - 0.2 && <div style={{ marginTop: 14, ...pop(t, at(s, 3)) }}><Kicker size={28 * f} color={teal}>Training data</Kicker></div>}
          </div>
          <div>
            {t >= at(s, 1) - 0.2 && (
              <Card style={{ padding: 24, ...pop(t, at(s, 1)) }}>
                <div style={{ fontSize: 24 * f, color: muted, fontWeight: 800 }}>🔁 During training</div>
                {loop.map((x, i) => (
                  <div key={x} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12, padding: "10px 14px", borderRadius: 16, background: active === i ? mint : "transparent", fontSize: 30 * f, fontWeight: 800, ...pop(t, at(s, 1) + 0.8 + i * 1.2) }}>
                    <span style={{ display: "inline-grid", placeItems: "center", width: 40 * f, height: 40 * f, borderRadius: 999, background: active === i ? teal : "#d9dde6", color: "#fff", fontSize: 22 * f, flexShrink: 0 }}>{i + 1}</span>
                    {x}
                  </div>
                ))}
                <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700, marginTop: 12, opacity: ramp(t, at(s, 1) + 4.6, at(s, 1) + 5.2) }}>…and again, so the next prediction is better</div>
              </Card>
            )}
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 14 }}>
              {t >= at(s, 2) - 0.2 && <div style={pop(t, at(s, 2))}><Kicker size={28 * f} color={violet}>= Machine learning</Kicker></div>}
              {t >= at(s, 4) - 0.2 && <div style={pop(t, at(s, 4))}><Kicker size={28 * f} color={ink}>The trained system: a model</Kicker></div>}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 3. Testing */
function Testing({ t, mobile }: P) {
  const s = "testing";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#f6f1e6" }}>
        <div style={stage(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={28 * f} color={muted}>📱 Maya looks at her phone</Kicker></div>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Maya" colour={mayaColour} f={f}>How do they know it’s learned anything useful?</Bubble>}
          {t >= at(s, 2) - 0.2 && <Bubble t={t} start={at(s, 2)} who="Sam" colour={samColour} f={f} right>They test it with different examples. Ones it didn’t practise on.</Bubble>}
        </div>
      </AbsoluteFill>
    );
  }
  const sheet = (title: string, qs: string[], tone: string, start: number) => (
    <Card style={{ background: tone, padding: 24, ...pop(t, start) }}>
      <div style={{ fontSize: 28 * f, fontWeight: 900 }}>{title}</div>
      {qs.map((q, i) => (
        <div key={q} style={{ fontSize: 24 * f, fontWeight: 700, marginTop: 10 }}>{i + 1}. {q}</div>
      ))}
    </Card>
  );
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: 20 }}>
          {sheet("📝 Practice questions", ["Question A", "Question B", "Question C"], lavender, at(s, 3))}
          {t >= at(s, 4) - 0.2 && (
            <div>
              {sheet("📄 Exam with the same questions", ["Question A", "Question B", "Question C"], blush, at(s, 4))}
              <div style={{ fontSize: 26 * f, fontWeight: 800, color: red, marginTop: 10, ...pop(t, at(s, 4) + 2.2) }}>You might pass by remembering the answers</div>
            </div>
          )}
        </div>
        {t >= at(s, 5) - 0.2 && (
          <Card style={{ marginTop: 18, background: mint, padding: 24, ...pop(t, at(s, 5)) }}>
            <div style={{ fontSize: 28 * f, fontWeight: 900 }}>📄 Exam with new questions</div>
            <div style={{ fontSize: 26 * f, fontWeight: 700, marginTop: 6 }}>Shows whether you can use what you learned</div>
          </Card>
        )}
        {t >= at(s, 6) - 0.2 && <div style={{ marginTop: 16, ...pop(t, at(s, 6)) }}><Kicker size={28 * f} color={teal}>AI is tested with examples it didn’t practise on</Kicker></div>}
      </div>
    </AbsoluteFill>
  );
}

/* 4. The tea urn */
function UrnScene({ t, mobile }: P) {
  const s = "urn";
  const f = mobile ? 0.86 : 1;
  const text = typed("Can Rosa bring the…", t, at(s, 1), at(s, 1) + 1.1);
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={{ ...stage(mobile), display: "flex", flexDirection: mobile ? "column" : "row", gap: 30, alignItems: "flex-start" }}>
        <div style={{ flex: mobile ? undefined : "0 0 640px", width: mobile ? "100%" : undefined, ...pop(t, at(s, 0)) }}>
          <Keyboard f={f * 0.9} to="Rosa" text={text} chips={["kids", "car", "food"]} chosen={t >= at(s, 2) + 0.6 ? "kids" : undefined} chipsOn={ramp(t, at(s, 2) - 0.2, at(s, 2) + 0.3)} />
        </div>
        <div style={{ flex: 1 }}>
          {t >= at(s, 2) - 0.2 && <div style={pop(t, at(s, 2))}><Kicker size={28 * f} color={red}>Suggested: “kids”</Kicker></div>}
          {t >= at(s, 3) - 0.2 && <Bubble t={t} start={at(s, 3)} who="Maya" colour={mayaColour} f={f}>Kids? I need the big tea urn.</Bubble>}
          {t >= at(s, 3) + 1 && <div style={{ marginTop: 16, ...pop(t, at(s, 3) + 1.2) }}><Urn size={110 * f} /></div>}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 6. A familiar pattern */
function Pattern({ t, mobile }: P) {
  const s = "pattern";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 2) - 0.1) {
    const on = ramp(t, at(s, 2) + 2.5, at(s, 2) + 3);
    return (
      <AbsoluteFill style={{ background: "#f3f0fa" }}>
        <div style={stage(mobile)}>
          <Card style={{ padding: 24, ...pop(t, at(s, 2)) }}>
            <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700 }}>⚙️ Keyboard settings (example)</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, marginTop: 14 }}>
              <span style={{ fontSize: 32 * f, fontWeight: 800 }}>Personalise suggestions from my typing</span>
              <span style={{ width: 84 * f, height: 46 * f, borderRadius: 999, background: on > 0.5 ? teal : "#c9c3e8", position: "relative", flexShrink: 0, display: "inline-block" }}>
                <span style={{ position: "absolute", top: 5 * f, left: (5 + on * 38) * f, width: 36 * f, height: 36 * f, borderRadius: 999, background: "#fff" }} />
              </span>
            </div>
            <div style={{ fontSize: 24 * f, color: muted, fontWeight: 700, marginTop: 10 }}>Depends on the keyboard and its settings</div>
          </Card>
          {t >= at(s, 3) - 0.2 && (
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 22 }}>
              <div style={pop(t, at(s, 3))}><Kicker size={28 * f} color={muted}>Might help with:</Kicker></div>
              {["A name you use often", "A favourite phrase"].map((x, i) => (
                <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 3) + 0.6 + i * 0.6) }}>{x}</span>
              ))}
            </div>
          )}
        </div>
      </AbsoluteFill>
    );
  }
  const bars = [
    { text: "bring the kids", w: 1 },
    { text: "bring the food", w: 0.55 },
    { text: "bring the tea urn", w: 0.06 },
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 36 * f, fontWeight: 900, ...pop(t, at(s, 0)) }}>How often each phrase appears in the examples (illustration)</div>
        <Card style={{ marginTop: 20, padding: 24, ...pop(t, at(s, 0) + 0.8) }}>
          {bars.map((b, i) => (
            <div key={b.text} style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "300px 1fr", alignItems: "center", gap: 14, marginTop: i ? 16 : 0 }}>
              <span style={{ fontSize: 28 * f, fontWeight: 800 }}>“{b.text}”</span>
              <span style={{ display: "block", height: 34 * f, borderRadius: 999, background: i === 0 ? violet : i === 2 ? red : "#c9c3e8", width: `${Math.max(3, b.w * 100 * ramp(t, at(s, 0) + 1 + i * 0.4, at(s, 0) + 2 + i * 0.4))}%` }} />
            </div>
          ))}
        </Card>
        {t >= at(s, 1) - 0.2 && (
          <Card style={{ marginTop: 18, background: "#fff4e0", ...pop(t, at(s, 1)) }}>
            <div style={{ fontSize: 32 * f, fontWeight: 800 }}>A suggestion can fit the words and still miss what you meant</div>
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 7. Using is not training */
function Using({ t, mobile }: P) {
  const s = "using";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#f6f1e6" }}>
        <div style={stage(mobile)}>
          <Bubble t={t} start={at(s, 0)} who="Maya" colour={mayaColour} f={f}>But does every AI learn from me every time I use it?</Bubble>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f} right>Not automatically.</Bubble>}
        </div>
      </AbsoluteFill>
    );
  }
  if (t >= at(s, 5) - 0.1) {
    return (
      <AbsoluteFill style={{ background: paper }}>
        <div style={stage(mobile)}>
          <div style={{ fontSize: 40 * f, fontWeight: 900, ...pop(t, at(s, 5)) }}>Even after testing, a model can make mistakes</div>
          {t >= at(s, 6) - 0.2 && (
            <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 22 }}>
              {[["🏷️", "An unfamiliar name"], ["🗣️", "A different way of speaking"], ["❓", "A situation missing from its examples"]].map(([icon, x], i) => (
                <Card key={x} style={{ display: "flex", alignItems: "center", gap: 14, padding: 20, ...pop(t, at(s, 6) + i * 1.4) }}>
                  <span style={{ fontSize: 40 * f }}>{icon}</span>
                  <span style={{ fontSize: 28 * f, fontWeight: 800 }}>{x}</span>
                </Card>
              ))}
            </div>
          )}
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, ...pop(t, at(s, 2)) }}>
          <Card style={{ padding: 20, background: lavender }}>
            <div style={{ fontSize: 28 * f, fontWeight: 900 }}>🔁 Training</div>
            <div style={{ fontSize: 24 * f, fontWeight: 700, marginTop: 6 }}>The model learns from examples and changes</div>
          </Card>
          <Card style={{ padding: 20, background: mint }}>
            <div style={{ fontSize: 28 * f, fontWeight: 900 }}>▶ Using</div>
            <div style={{ fontSize: 24 * f, fontWeight: 700, marginTop: 6 }}>The trained model makes predictions</div>
          </Card>
        </div>
        {t >= at(s, 3) - 0.2 && (
          <div style={{ marginTop: 20, ...pop(t, at(s, 3)) }}>
            <ChatWindow f={f * 0.9}>
              <Msg you f={f * 0.85}>The summer fair is on Saturday.</Msg>
              {t >= at(s, 3) + 1.2 && <Msg f={f * 0.85}>Thanks, noted.</Msg>}
              {t >= at(s, 3) + 2.2 && <Msg you f={f * 0.85}>What day did I say the fair was?</Msg>}
              {t >= at(s, 3) + 3.4 && <Msg f={f * 0.85}>You said Saturday.</Msg>}
            </ChatWindow>
          </div>
        )}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
          {t >= at(s, 3) + 3.6 && <div style={pop(t, at(s, 3) + 3.8)}><Kicker size={26 * f} color={teal}>✓ Uses what you said earlier in this conversation</Kicker></div>}
          {t >= at(s, 4) - 0.2 && <div style={pop(t, at(s, 4))}><Kicker size={26 * f} color={ink}>≠ Permanently learned</Kicker></div>}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 8. Corrected */
function Correct({ t, mobile }: P) {
  const s = "correct";
  const f = mobile ? 0.86 : 1;
  const extra = typed(" tea urn", t, at(s, 0) + 1, at(s, 0) + 2.4);
  return (
    <>
      <Office tone="#eef6f3" />
      <MayaIn t={t} mobile={mobile} />
      <div style={beside(mobile)}>
        <div style={{ maxWidth: 720, ...pop(t, at(s, 0)) }}>
          <Keyboard f={f * 0.85} to="Rosa" text={`Can Rosa bring the${extra}`} chips={["kids", "car", "food"]} chipsOn={1 - 0.65 * ramp(t, at(s, 0) + 0.6, at(s, 0) + 1)} />
        </div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 18 }}>
          {t >= at(s, 1) - 0.2 && <div style={pop(t, at(s, 1))}><Kicker size={26 * f} color={teal}>✓ “centre” saved a few taps</Kicker></div>}
          {t >= at(s, 2) - 0.2 && <div style={pop(t, at(s, 2))}><Kicker size={26 * f} color={violet}>✎ “kids” needed correcting</Kicker></div>}
        </div>
      </div>
    </>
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
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Think of a suggestion your phone makes.</div>
          {t >= at(s, 1) - 0.2 && <div style={{ fontSize: 34 * f, fontWeight: 800, color: teal, marginTop: 18, ...pop(t, at(s, 1)) }}>What patterns might help it make that suggestion?</div>}
          {t >= at(s, 2) - 0.2 && <div style={{ fontSize: 34 * f, fontWeight: 800, color: violet, marginTop: 14, ...pop(t, at(s, 2)) }}>And when might those patterns let it down?</div>}
        </Card>
        {t >= at(s, 0) + 2 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["⌨️ Next word", "✏️ Autocorrect", "🔎 Search suggestions"].map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 0) + 2.2 + i * 0.5) }}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function HowDidMyKeyboardLearn({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/how-did-my-keyboard-learn/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "course" && <Course {...local} />}
        {scene.id === "training" && <Training {...local} />}
        {scene.id === "testing" && <Testing {...local} />}
        {scene.id === "urn" && <UrnScene {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="Why might the keyboard suggest the wrong word?" />}
        {scene.id === "pattern" && <Pattern {...local} />}
        {scene.id === "using" && <Using {...local} />}
        {scene.id === "correct" && <Correct {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
