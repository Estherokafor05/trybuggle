import React from "react";
import { AbsoluteFill, Html5Audio, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/mum-its-me/narration.json";
import { Avatar, Bubble, ChoiceScreen } from "./chatKit";
import { Card, Check, Kicker, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, type Look } from "./Person";

// Episode 3.2: Mum, It's Me. Every number on screen is made up and masked, so
// none can be a real phone or bank account number.
const at = cueStart(narration);
const mum: Look = {
  skin: "#b97554",
  shade: "#9c5f43",
  hair: "#6b5d58",
  hairStyle: "bun",
  top: "#f7ead5",
  jacket: "#b8476a",
  jacketLine: "#9a3858",
  trousers: "#3a3550",
  glasses: true,
};
const mayaColour = violet;
const mumColour = "#b8476a";
const unknown = "+44 7••• ••• 392";

function MumIn({ t, mobile, hold = 0, mood = "calm" }: P & { hold?: number; mood?: "calm" | "thinking" | "smile" }) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={mum} time={t} hold={hold} mood={mood} />
    </div>
  );
}
/** The approved Lesson 1 kitchen, dimmed for a Tuesday evening. */
function Kitchen({ mobile }: { mobile: boolean }) {
  return (
    <>
      <Img
        src={staticFile("lessons/what-is-ai/kitchen.png")}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: mobile ? "45% center" : "center" }}
      />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #1f2150aa 0%, #2c254777 55%, #1a142844 100%)" }} />
      <AbsoluteFill style={{ background: mobile ? "linear-gradient(180deg, #fffdf8ee 0%, #fffdf8cc 48%, #fffdf800 62%)" : "linear-gradient(90deg, #fffdf800 0%, #fffdf800 28%, #fffdf8d9 36%, #fffdf8e6 100%)" }} />
    </>
  );
}
/** A phone screen with a header line. */
function Phone({ title, sub, children, f, style }: { title: string; sub?: string; children: React.ReactNode; f: number; style?: React.CSSProperties }) {
  return (
    <div style={{ background: ink, borderRadius: 44, padding: 14, boxShadow: "0 20px 50px #17243c33", ...style }}>
      <div style={{ background: "#fff", borderRadius: 32, overflow: "hidden" }}>
        <div style={{ background: "#f3f1fb", padding: "14px 22px", borderBottom: "2px solid #e2ddf5" }}>
          <div style={{ fontSize: 28 * f, fontWeight: 800 }}>{title}</div>
          {sub && <div style={{ fontSize: 20 * f, color: muted, fontWeight: 700 }}>{sub}</div>}
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}
/** A voice note with a waveform that moves while it plays. */
function VoiceNote({ t, from, to, f, words, fake = false }: { t: number; from: number; to: number; f: number; words?: string; fake?: boolean }) {
  const playing = t >= from && t <= to;
  const heard = to > from ? ramp(t, from, to) : 0;
  return (
    <div style={{ background: lavender, borderRadius: 22, padding: "14px 18px", marginTop: 12, position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ display: "inline-grid", placeItems: "center", width: 48 * f, height: 48 * f, borderRadius: 999, background: violet, color: "#fff", fontSize: 22 * f, flexShrink: 0 }}>{playing ? "❚❚" : "▶"}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 4, height: 50 * f, flex: 1 }}>
          {Array.from({ length: 26 }, (_, i) => {
            const base = 10 + ((i * 37) % 26);
            const live = playing ? Math.abs(Math.sin(t * 9 + i * 1.3)) * 18 : 0;
            return <span key={i} style={{ width: 6, borderRadius: 3, height: (base + live) * f, background: i / 26 <= heard ? violet : "#c9c3e8" }} />;
          })}
        </div>
      </div>
      {words && <div style={{ fontSize: 30 * f, fontWeight: 700, marginTop: 10, opacity: from < 0 ? 1 : ramp(t, from, from + 0.4) }}>“{words}”</div>}
      {fake && (
        <span style={{ position: "absolute", right: 14, top: -18, background: red, color: "#fff", fontWeight: 900, fontSize: 26 * f, padding: "6px 16px", borderRadius: 10, transform: "rotate(6deg)" }}>FAKE</span>
      )}
    </div>
  );
}
function Line({ t, start, children, f, colour = ink, size = 32 }: { t: number; start: number; children: React.ReactNode; f: number; colour?: string; size?: number }) {
  return t >= start - 0.2 ? <div style={{ fontSize: size * f, fontWeight: 800, color: colour, marginTop: 16, ...pop(t, start) }}>{children}</div> : null;
}

/* 1. A voice note */
function Note({ t, mobile }: P) {
  const s = "note";
  const f = mobile ? 0.86 : 1;
  return (
    <>
      <Kitchen mobile={mobile} />
      <MumIn t={t} mobile={mobile} hold={ramp(t, at(s, 0) + 4, at(s, 0) + 5)} mood={t >= at(s, 3) ? "smile" : "calm"} />
      <div style={beside(mobile)}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f}>Tuesday evening</Kicker></div>
          <div style={pop(t, at(s, 0) + 1.5)}><Kicker size={30 * f} color={mumColour}>🍲 Making dinner</Kicker></div>
        </div>
        {t >= at(s, 0) + 3.6 && (
          <Phone f={f} title="Unknown number" sub={unknown} style={{ marginTop: 24, maxWidth: 760, ...pop(t, at(s, 0) + 3.8) }}>
            <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>🎙 New voice note</div>
            <VoiceNote t={t} from={at(s, 1)} to={at(s, 1) + 1.4} f={f} words={t >= at(s, 1) - 0.1 ? "Hi Mum. It’s me." : undefined} />
          </Phone>
        )}
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 18 }}>
          {t >= at(s, 2) - 0.2 && <div style={pop(t, at(s, 2))}><Kicker size={26 * f} color={muted}>🔥 Cooker turned down</Kicker></div>}
          {t >= at(s, 3) - 0.2 && <div style={pop(t, at(s, 3))}><Kicker size={26 * f} color={violet}>It sounds like Maya</Kicker></div>}
        </div>
      </div>
    </>
  );
}

/* 2. Send it now */
function Urgent({ t, mobile }: P) {
  const s = "urgent";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#f3f0fa" }}>
        <div style={stage(mobile)}>
          <Phone f={f} title="Unknown number" sub={unknown} style={{ maxWidth: 1250 }}>
            <VoiceNote t={t} from={at(s, 0)} to={at(s, 0) + 5.6} f={f * 0.92} words="My phone’s broken. I’ve borrowed someone’s phone. I’m stuck and need money to get home." />
            {t >= at(s, 1) - 0.2 && (
              <div style={{ background: "#fff4e0", border: "3px solid #e8a33d", borderRadius: 18, padding: "12px 18px", marginTop: 12, fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1)) }}>
                💷 Sort code ••-••-17 · Account ••••• 041
              </div>
            )}
            {t >= at(s, 2) - 0.2 && (
              <div style={pop(t, at(s, 2))}>
                <VoiceNote t={t} from={at(s, 2)} to={at(s, 2) + 3.3} f={f * 0.92} words="Please send it now. I can’t talk. I’ll explain later." />
              </div>
            )}
          </Phone>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <>
      <Kitchen mobile={mobile} />
      <MumIn t={t} mobile={mobile} hold={1} mood={t >= at(s, 5) ? "thinking" : "calm"} />
      <div style={beside(mobile)}>
        <Phone f={f} title="Your banking app" sub="Pay someone new" style={{ maxWidth: 720, ...pop(t, at(s, 3)) }}>
          {[
            ["Sort code", "••-••-17"],
            ["Account number", "••••• 041"],
            ["Reference", "Get home"],
          ].map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 20, padding: "10px 0", borderBottom: "2px solid #eceaf3", fontSize: 26 * f }}>
              <span style={{ color: muted, fontWeight: 700 }}>{k}</span>
              <span style={{ fontWeight: 800 }}>{v}</span>
            </div>
          ))}
          <div style={{ marginTop: 16, background: violet, color: "#fff", borderRadius: 999, padding: "12px 0", textAlign: "center", fontSize: 28 * f, fontWeight: 900, transform: `scale(${1 + 0.03 * Math.sin(t * 7)})` }}>Send money</div>
        </Phone>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 18 }}>
          {t >= at(s, 4) - 0.2 && <div style={pop(t, at(s, 4))}><Kicker size={26 * f} color={mumColour}>Maya needs help</Kicker></div>}
          {t >= at(s, 5) - 0.2 && <div style={pop(t, at(s, 5))}><Kicker size={26 * f} color={ink}>Don’t leave her stranded</Kicker></div>}
        </div>
      </div>
    </>
  );
}

/* 4. Call the number you know */
function Call({ t, mobile }: P) {
  const s = "call";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    return (
      <>
        <Kitchen mobile={mobile} />
        <MumIn t={t} mobile={mobile} hold={1} mood="thinking" />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f} color={teal}>✋ Mum stops</Kicker></div>
          <Phone f={f} title="Contacts" style={{ marginTop: 22, maxWidth: 720, ...pop(t, at(s, 0) + 0.8) }}>
            {[
              ["Maya", "Mobile · saved", true],
              ["Maya (work)", "Community centre", false],
            ].map(([name, sub, main]) => (
              <div key={String(name)} style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 10px", borderRadius: 16, background: main && t >= at(s, 1) - 0.1 ? mint : "transparent" }}>
                <Avatar name="Maya" colour={mayaColour} />
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontSize: 30 * f, fontWeight: 800 }}>{name}</span>
                  <span style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>{sub}</span>
                </span>
                {main && t >= at(s, 1) - 0.1 && <span style={{ fontSize: 26 * f, fontWeight: 900, color: teal, ...pop(t, at(s, 1)) }}>📞 Calling…</span>}
              </div>
            ))}
          </Phone>
          {t >= at(s, 1) + 0.6 && <div style={{ marginTop: 18, ...pop(t, at(s, 1) + 0.8) }}><Kicker size={26 * f} color={ink}>The number she normally uses</Kicker></div>}
        </div>
      </>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 2) - 0.3)}><Kicker size={26 * f} color={teal}>📞 On the phone to Maya’s usual number</Kicker></div>
        <Bubble t={t} start={at(s, 2)} who="Maya" colour={mayaColour} f={f}>Hi Mum!</Bubble>
        {t >= at(s, 3) - 0.2 && <Bubble t={t} start={at(s, 3)} who="Mum" colour={mumColour} f={f} right>Where are you?</Bubble>}
        {t >= at(s, 4) - 0.2 && <Bubble t={t} start={at(s, 4)} who="Maya" colour={mayaColour} f={f}>At the centre. Looking for my keys. Why?</Bubble>}
        {t >= at(s, 5) + 1 && <Bubble t={t} start={at(s, 5) + 1.2} who="Mum" colour={mumColour} f={f} right>I’ve just had a message. It sounded exactly like you.</Bubble>}
      </div>
    </AbsoluteFill>
  );
}

/* 5. The voice was fake */
function Fake({ t, mobile }: P) {
  const s = "fake";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    const steps = [
      { icon: "🎥", text: "Recordings of someone speaking", on: at(s, 1) + 2.6 },
      { icon: "🤖", text: "AI copies the sound of their voice", on: at(s, 1) + 0.6 },
      { icon: "🎙", text: "A new voice note they never said", on: at(s, 1) + 3.6 },
    ];
    return (
      <AbsoluteFill style={{ background: paper }}>
        <div style={stage(mobile)}>
          <div style={{ maxWidth: 760, ...pop(t, at(s, 0)) }}>
            <VoiceNote t={t} from={-1} to={-1} f={f} words="Hi Mum. It’s me." fake={t >= at(s, 0) + 0.6} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 26 }}>
            {steps.map((m) =>
              t >= m.on - 0.2 ? (
                <Card key={m.text} style={{ display: "flex", alignItems: "center", gap: 14, padding: 20, ...pop(t, m.on) }}>
                  <span style={{ fontSize: 44 * f }}>{m.icon}</span>
                  <span style={{ fontSize: 28 * f, fontWeight: 800 }}>{m.text}</span>
                </Card>
              ) : null,
            )}
          </div>
          {t >= at(s, 2) - 0.2 && (
            <Card style={{ marginTop: 20, background: blush, display: "flex", gap: 18, alignItems: "center", ...pop(t, at(s, 2)) }}>
              <span style={{ fontSize: 52 * f }}>▶️</span>
              <span>
                <span style={{ display: "block", fontSize: 24 * f, color: red, fontWeight: 800 }}>A clip from a video online</span>
                <span style={{ fontSize: 32 * f, fontWeight: 800 }}>may give a scammer material to work with</span>
              </span>
            </Card>
          )}
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <>
      <Kitchen mobile={mobile} />
      <MumIn t={t} mobile={mobile} hold={1} mood={t >= at(s, 5) ? "smile" : "thinking"} />
      <div style={beside(mobile)}>
        <div style={{ maxWidth: 720, ...pop(t, at(s, 3)) }}>
          <VoiceNote t={t} from={at(s, 3) + 0.2} to={at(s, 3) + 1.5} f={f} words="Hi Mum. It’s me." fake />
        </div>
        {t >= at(s, 4) - 0.2 && <Bubble t={t} start={at(s, 4)} who="Mum" colour={mumColour} f={f}>But it even sounds like the way you say ‘Mum’.</Bubble>}
        {t >= at(s, 5) - 0.2 && <Bubble t={t} start={at(s, 5)} who="Maya" colour={mayaColour} f={f} right>I know. Calling me was the right thing to do.</Bubble>}
      </div>
    </>
  );
}

/* 6. A family code word */
function Codeword({ t, mobile }: P) {
  const s = "codeword";
  const f = mobile ? 0.86 : 1;
  const steps = [
    { text: "Ask for the code word", on: at(s, 2) + 2.2 },
    { text: "Still call back on a number you already know", on: at(s, 3) },
  ];
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <Card style={{ display: "flex", alignItems: "center", gap: 22, ...pop(t, at(s, 0)) }}>
          <span style={{ fontSize: 64 * f }}>👪</span>
          <span style={{ flex: 1 }}>
            <span style={{ display: "block", fontSize: 26 * f, color: muted, fontWeight: 700 }}>The family agree on</span>
            <span style={{ fontSize: 42 * f, fontWeight: 900 }}>A private code word</span>
          </span>
          <span style={{ background: ink, color: "#fff", borderRadius: 16, padding: "12px 20px", fontSize: 34 * f, fontWeight: 900, letterSpacing: 6, opacity: ramp(t, at(s, 0) + 2.5, at(s, 0) + 3) }}>🔒 ••••••</span>
        </Card>
        {t >= at(s, 1) - 0.2 && <div style={{ marginTop: 18, ...pop(t, at(s, 1)) }}><Kicker size={28 * f} color={red}>🚫 Never shared online</Kicker></div>}
        {t >= at(s, 2) - 0.2 && (
          <Card style={{ marginTop: 22, background: paper, ...pop(t, at(s, 2)) }}>
            <div style={{ fontSize: 26 * f, color: violet, fontWeight: 800 }}>Someone asks for urgent help?</div>
            {steps.map((x, i) =>
              t >= x.on - 0.2 ? (
                <div key={x.text} style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16, fontSize: 32 * f, fontWeight: 800, ...pop(t, x.on) }}>
                  <Check on size={44 * f} />
                  {i + 1}. {x.text}
                </div>
              ) : null,
            )}
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 7. Reasons to stop and check */
function Signs({ t, mobile }: P) {
  const s = "signs";
  const f = mobile ? 0.86 : 1;
  if (t >= at(s, 5) - 0.1) {
    return (
      <AbsoluteFill style={{ background: paper }}>
        <div style={stage(mobile)}>
          <div style={pop(t, at(s, 5))}><Kicker size={30 * f} color={red}>Already sent money?</Kicker></div>
          <Card style={{ marginTop: 22, display: "flex", gap: 20, alignItems: "center", background: mint, ...pop(t, at(s, 5) + 1) }}>
            <span style={{ fontSize: 60 * f }}>📞</span>
            <span style={{ fontSize: 36 * f, fontWeight: 800 }}>Contact your bank or payment service straight away</span>
          </Card>
          {t >= at(s, 5) + 4 && <Line t={t} start={at(s, 5) + 4.2} f={f} colour={teal}>✓ Use its official contact details</Line>}
          {t >= at(s, 6) - 0.2 && <Line t={t} start={at(s, 6)} f={f} colour={teal}>✓ Tell them what happened</Line>}
        </div>
      </AbsoluteFill>
    );
  }
  const who = ["Your child", "Your partner", "A friend", "Your manager"];
  const asks = [
    { text: "Send money now", on: at(s, 3) },
    { text: "Keep it quiet", on: at(s, 3) + 1.3 },
    { text: "Don’t call back", on: at(s, 3) + 2.4 },
  ];
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 40 * f, fontWeight: 900, ...pop(t, at(s, 0)) }}>⏱ It tries to make you act before you’ve had time to think</div>
        {t >= at(s, 1) - 0.2 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
            {who.map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 26 * f, fontWeight: 800, ...pop(t, at(s, 1) + 1.3 + i * 0.6) }}>🎙 {x}</span>
            ))}
          </div>
        )}
        {t >= at(s, 2) - 0.2 && <Line t={t} start={at(s, 2)} f={f} colour={muted} size={30}>👂 Listen to what they’re asking you to do</Line>}
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 16 }}>
          {asks.map((a) =>
            t >= a.on - 0.2 ? (
              <Card key={a.text} style={{ padding: 20, background: blush, fontSize: 32 * f, fontWeight: 900, color: red, textAlign: "center", ...pop(t, a.on) }}>
                {a.text}
              </Card>
            ) : null,
          )}
        </div>
        {t >= at(s, 4) - 0.2 && (
          <div style={{ marginTop: 20, ...pop(t, at(s, 4)) }}>
            <Kicker size={32 * f} color={teal}>✋ Reasons to stop and check</Kicker>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 8. Found my keys */
function Keys({ t, mobile }: P) {
  const s = "keys";
  const f = mobile ? 0.86 : 1;
  return (
    <>
      <Kitchen mobile={mobile} />
      <MumIn t={t} mobile={mobile} hold={ramp(t, at(s, 1), at(s, 1) + 0.8)} mood="smile" />
      <div style={beside(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={30 * f} color={mumColour}>🍲 Back to dinner</Kicker></div>
        {t >= at(s, 1) - 0.2 && (
          <Phone f={f} title="Maya" sub="Mobile · saved" style={{ marginTop: 24, maxWidth: 720, ...pop(t, at(s, 1) + 1.2) }}>
            <div style={{ display: "inline-block", background: lavender, borderRadius: 22, padding: "14px 22px", fontSize: 34 * f, fontWeight: 700, opacity: ramp(t, at(s, 2) - 0.3, at(s, 2)) }}>
              Found my keys. 🔑
            </div>
          </Phone>
        )}
        {t >= at(s, 1) + 2 && <div style={{ marginTop: 18, ...pop(t, at(s, 1) + 2.2) }}><Kicker size={26 * f} color={teal}>✓ From her usual number</Kicker></div>}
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
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Who could you talk to about checking urgent messages?</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 36 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>And which saved number would you use to reach them?</div>
          )}
        </Card>
        {t >= at(s, 0) + 2.4 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["👪 Family", "🧑‍🤝‍🧑 A friend", "💼 Your manager"].map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 0) + 2.6 + i * 0.5) }}>{x}</span>
            ))}
            {t >= at(s, 1) + 1.4 && <span style={{ background: mint, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1) + 1.6) }}>📞 Saved number ✓</span>}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function MumItsMe({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/mum-its-me/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "note" && <Note {...local} />}
        {scene.id === "urgent" && <Urgent {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="What should Mum do before sending the money?" />}
        {scene.id === "call" && <Call {...local} />}
        {scene.id === "fake" && <Fake {...local} />}
        {scene.id === "codeword" && <Codeword {...local} />}
        {scene.id === "signs" && <Signs {...local} />}
        {scene.id === "keys" && <Keys {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
