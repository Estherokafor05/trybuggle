import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/the-perfect-job-offer/narration.json";
import { Bubble, ChoiceScreen, MayaIn, Msg, typed } from "./chatKit";
import { Card, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, type Look } from "./Person";

// Episode 3.4: The Perfect Job Offer. The company, its recruiter and every
// detail on screen are made up. No real brands, links or numbers appear.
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
const company = "Glimmerbrook Office Services";
const samColour = "#2f5d8f";
const mayaColour = violet;

function SamIn({ t, mobile, hold = 0, mood = "calm" }: P & { hold?: number; mood?: "calm" | "thinking" | "smile" }) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={sam} time={t} hold={hold} mood={mood} />
    </div>
  );
}
function Logo({ size = 56 }: { size?: number }) {
  return (
    <span style={{ display: "inline-grid", placeItems: "center", width: size, height: size, borderRadius: 16, background: `linear-gradient(135deg, ${teal}, ${violet})`, color: "#fff", fontWeight: 900, fontSize: size * 0.5, flexShrink: 0 }}>G</span>
  );
}
/** A chat window for the "AI recruiting assistant". */
function Recruiter({ children, f }: { children: React.ReactNode; f: number }) {
  return (
    <div style={{ background: "#fff", border: `4px solid ${ink}`, borderRadius: 30, overflow: "hidden", boxShadow: "0 20px 50px #17243c26" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 22px", background: "#f3f1fb", borderBottom: "2px solid #e2ddf5" }}>
        <Logo size={44} />
        <span>
          <span style={{ display: "block", fontSize: 26 * f, fontWeight: 800 }}>{company}</span>
          <span style={{ fontSize: 20 * f, color: muted, fontWeight: 700 }}>AI recruiting assistant</span>
        </span>
      </div>
      <div style={{ padding: 22 }}>{children}</div>
    </div>
  );
}
const hl = (on: boolean): React.CSSProperties => ({ background: on ? "#ffe08a" : "transparent", borderRadius: 6, padding: "0 4px", margin: "0 -4px" });

/* 1. The ideal job */
function Advert({ t, mobile }: P) {
  const s = "advert";
  const f = mobile ? 0.86 : 1;
  const perks = [
    { icon: "🗂️", text: "Admin job", on: at(s, 3) },
    { icon: "🏠", text: "Working from home", on: at(s, 3) + 1.1 },
    { icon: "🕒", text: "Flexible hours", on: at(s, 3) + 2.6 },
    { icon: "💷", text: "Good pay", on: at(s, 3) + 4 },
  ];
  const applied = t >= at(s, 4);
  return (
    <>
      <Office tone="#efecf8" />
      <SamIn t={t} mobile={mobile} hold={1} mood={t >= at(s, 2) ? "smile" : "thinking"} />
      <div style={beside(mobile)}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <div style={pop(t, at(s, 0))}><Kicker size={30 * f}>Thursday evening</Kicker></div>
          <div style={pop(t, at(s, 0) + 1.6)}><Kicker size={30 * f} color={samColour}>Job adverts</Kicker></div>
          {t >= at(s, 1) - 0.2 && <div style={pop(t, at(s, 1))}><Kicker size={30 * f} color={muted}>Applying for weeks</Kicker></div>}
        </div>
        {t >= at(s, 2) - 0.2 && (
          <Card style={{ marginTop: 24, maxWidth: 760, ...pop(t, at(s, 2)) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Logo />
              <span>
                <span style={{ display: "block", fontSize: 34 * f, fontWeight: 900 }}>Admin Assistant</span>
                <span style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>{company}</span>
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 20 }}>
              {perks.map((p) =>
                t >= p.on - 0.2 ? (
                  <div key={p.text} style={{ background: mint, borderRadius: 16, padding: "10px 16px", fontSize: 26 * f, fontWeight: 800, ...pop(t, p.on) }}>
                    {p.icon} {p.text}
                  </div>
                ) : null,
              )}
            </div>
            <div style={{ marginTop: 20, background: applied ? teal : violet, color: "#fff", borderRadius: 999, padding: "12px 0", textAlign: "center", fontSize: 28 * f, fontWeight: 900, transform: `scale(${applied ? 1 : 1 + 0.03 * Math.sin(t * 6)})` }}>
              {applied ? "✓ Applied" : "Apply now"}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}

/* 2. An offer letter */
function Assistant({ t, mobile }: P) {
  const s = "assistant";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    const hello = "Hi Sam! I’m the company’s AI recruiting assistant. Your experience looks like a great match.";
    return (
      <AbsoluteFill style={{ background: "#f3f0fa" }}>
        <div style={stage(mobile)}>
          <div style={{ marginBottom: 18, ...pop(t, at(s, 0)) }}><Kicker size={28 * f} color={violet}>⚡ Almost immediately</Kicker></div>
          <div style={pop(t, at(s, 0) + 0.8)}>
            <Recruiter f={f}>
              {t >= at(s, 1) - 0.4 ? <Msg f={f}>{typed(hello, t, at(s, 1) - 0.3, at(s, 1) + 4.5)}</Msg> : <Msg f={f}>• • •</Msg>}
              {t >= at(s, 2) - 0.2 && (
                <>
                  <Msg f={f} style={pop(t, at(s, 2))}>Have you done admin work before?</Msg>
                  {t >= at(s, 2) + 1.6 && <Msg you f={f} style={pop(t, at(s, 2) + 1.8)}>Yes, in an office for two years.</Msg>}
                </>
              )}
            </Recruiter>
          </div>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <>
      <Office tone="#efecf8" />
      <SamIn t={t} mobile={mobile} hold={1} mood={t >= at(s, 5) - 0.1 ? "smile" : "calm"} />
      <div style={beside(mobile)}>
        <div style={pop(t, at(s, 3))}><Kicker size={28 * f} color={muted}>A few minutes later</Kicker></div>
        <Card style={{ marginTop: 20, maxWidth: 760, background: "#fff", ...pop(t, at(s, 3) + 0.8) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, ...pop(t, at(s, 4) + 2.2) }}>
            <Logo size={52} />
            <span style={{ fontSize: 26 * f, fontWeight: 800 }}>{company}</span>
          </div>
          <div style={{ fontSize: 34 * f, fontWeight: 900, marginTop: 16 }}>Offer of employment</div>
          <div style={{ fontSize: 30 * f, marginTop: 10 }}>
            Dear <span style={hl(t >= at(s, 4) && t < at(s, 4) + 2.2)}>Sam</span>,
          </div>
          <div style={{ fontSize: 24 * f, color: muted, marginTop: 8, lineHeight: 1.5 }}>We are delighted to offer you the role of Admin Assistant, working from home.</div>
          {t >= at(s, 4) + 2.8 && (
            <div style={{ marginTop: 16, ...pop(t, at(s, 4) + 3) }}>
              <div style={{ fontFamily: "'Brush Script MT', cursive", fontSize: 44 * f, color: "#2f3a8f" }}>J. Hartley</div>
              <div style={{ fontSize: 20 * f, color: muted, fontWeight: 700 }}>Head of People</div>
            </div>
          )}
        </Card>
        {t >= at(s, 5) - 0.2 && <Bubble t={t} start={at(s, 5)} who="Sam" colour={samColour} f={f}>Finally.</Bubble>}
      </div>
    </>
  );
}

/* 3. A fee to pay */
function Fee({ t, mobile }: P) {
  const s = "fee";
  const f = mobile ? 0.86 : 1;
  const b = at(s, 1);
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 0))}>
          <Recruiter f={f * 0.95}>
            {t >= b - 0.2 && (
              <Msg f={f * 0.95} style={pop(t, b)}>
                To reserve your place, please pay a <span style={hl(t >= b + 2.4)}>refundable training and equipment fee</span>.{" "}
                <span style={hl(t >= b + 5)}>Buy a gift card and send us the code</span> <span style={hl(t >= b + 6.8)}>within twenty-four hours</span>.
              </Msg>
            )}
            {t >= at(s, 2) - 0.2 && (
              <Msg f={f * 0.95} style={pop(t, at(s, 2))}>
                Please <span style={hl(t >= at(s, 2) + 0.8)}>keep the offer confidential</span> while we finish your paperwork.
              </Msg>
            )}
          </Recruiter>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
          {t >= at(s, 3) - 0.2 && <div style={pop(t, at(s, 3))}><Kicker size={28 * f} color={ink}>👀 Sam reads it twice</Kicker></div>}
          {t >= at(s, 3) + 1.6 && <div style={pop(t, at(s, 3) + 1.8)}><Kicker size={28 * f} color={samColour}>He really wants this job</Kicker></div>}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 5. Does this look right? */
function Call({ t, mobile }: P) {
  const s = "call";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    return (
      <>
        <Office tone="#f3f6ee" />
        <MayaIn t={t} mobile={mobile} checking={1} />
        <div style={beside(mobile)}>
          <div style={pop(t, at(s, 0))}><Kicker size={28 * f} color={samColour}>📷 Screenshot from Sam</Kicker></div>
          <Card style={{ marginTop: 20, maxWidth: 700, display: "flex", gap: 16, alignItems: "center", ...pop(t, at(s, 0) + 0.6) }}>
            <Logo size={48} />
            <span>
              <span style={{ display: "block", fontSize: 26 * f, fontWeight: 800 }}>Offer of employment</span>
              <span style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>+ “Buy a gift card and send us the code…”</span>
            </span>
          </Card>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f}>Does this look right to you?</Bubble>}
        </div>
      </>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 2))}><Kicker size={26 * f} color={teal}>📞 Maya calls Sam</Kicker></div>
        {t >= at(s, 3) - 0.2 && <Bubble t={t} start={at(s, 3)} who="Maya" colour={mayaColour} f={f}>Have you paid anything?</Bubble>}
        {t >= at(s, 4) - 0.2 && <Bubble t={t} start={at(s, 4)} who="Sam" colour={samColour} f={f} right>Not yet.</Bubble>}
        {t >= at(s, 5) - 0.2 && <Bubble t={t} start={at(s, 5)} who="Maya" colour={mayaColour} f={f}>Good. Let’s check who you’re speaking to.</Bubble>}
      </div>
    </AbsoluteFill>
  );
}

/* 6. Check the company */
function SearchBox({ text, f }: { text: string; f: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, background: "#fff", border: `3px solid ${ink}`, borderRadius: 999, padding: "14px 24px", fontSize: 30 * f, fontWeight: 700, minHeight: 44 }}>
      <span>🔎</span>
      <span>{text}</span>
    </div>
  );
}
function Search({ t, mobile }: P) {
  const s = "search";
  const f = mobile ? 0.86 : 1;
  const scam = t >= at(s, 2) - 0.1;
  const query = scam ? company + typed(" job scam", t, at(s, 2) + 2.4, at(s, 2) + 3.6) : typed(company, t, at(s, 0) + 0.4, at(s, 0) + 2.6);
  const results = [
    "“I got the same offer from their AI recruiting assistant”",
    "“They asked me for a gift card too”",
    "“Same letter, same logo, different name at the top”",
  ];
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 0))}><Kicker size={26 * f} color={violet}>Searching themselves, not using the message’s links</Kicker></div>
        <div style={{ marginTop: 20, ...pop(t, at(s, 0) + 0.2) }}><SearchBox text={query} f={f} /></div>
        {!scam && t >= at(s, 1) - 0.2 && (
          <Card style={{ marginTop: 20, ...pop(t, at(s, 1)) }}>
            <div style={{ fontSize: 30 * f, fontWeight: 800 }}>Looking for:</div>
            <div style={{ fontSize: 28 * f, fontWeight: 700, marginTop: 12 }}>🌐 A genuine company website</div>
            <div style={{ fontSize: 28 * f, fontWeight: 700, marginTop: 8, ...pop(t, at(s, 1) + 2) }}>☎️ Contact details they can check independently</div>
          </Card>
        )}
        {scam && t >= at(s, 3) - 0.2 && (
          <div style={{ marginTop: 18 }}>
            {results.map((r, i) => (
              <Card key={r} style={{ marginTop: 12, padding: 18, background: blush, fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 3) + i * 0.6) }}>⚠️ {r}</Card>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 7. It looked so professional */
function Polish({ t, mobile }: P) {
  const s = "polish";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    return (
      <>
        <Office tone="#efecf8" />
        <SamIn t={t} mobile={mobile} hold={1} mood="thinking" />
        <div style={beside(mobile)}>
          <Card style={{ maxWidth: 640, display: "flex", gap: 16, alignItems: "center", ...pop(t, at(s, 0)) }}>
            <Logo size={52} />
            <span style={{ fontSize: 30 * f, fontWeight: 800 }}>Offer of employment</span>
          </Card>
          {t >= at(s, 1) - 0.2 && <Bubble t={t} start={at(s, 1)} who="Sam" colour={samColour} f={f}>It looked so professional.</Bubble>}
        </div>
      </>
    );
  }
  if (t < at(s, 4) - 0.1) {
    const helps = [
      { icon: "✍️", text: "Smooth messages", on: at(s, 2) + 1.6 },
      { icon: "⚡", text: "Quick answers", on: at(s, 2) + 3.2 },
      { icon: "📄", text: "Convincing-looking documents", on: at(s, 2) + 5 },
    ];
    return (
      <AbsoluteFill style={{ background: paper }}>
        <div style={stage(mobile)}>
          <div style={{ fontSize: 40 * f, fontWeight: 900, ...pop(t, at(s, 2)) }}>AI can help scammers produce…</div>
          <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 22 }}>
            {helps.map((h) =>
              t >= h.on - 0.2 ? (
                <Card key={h.text} style={{ display: "flex", alignItems: "center", gap: 14, padding: 20, ...pop(t, h.on) }}>
                  <span style={{ fontSize: 44 * f }}>{h.icon}</span>
                  <span style={{ fontSize: 28 * f, fontWeight: 800 }}>{h.text}</span>
                </Card>
              ) : null,
            )}
          </div>
          {t >= at(s, 3) - 0.2 && (
            <Card style={{ marginTop: 22, background: "#fff4e0", ...pop(t, at(s, 3)) }}>
              <div style={{ fontSize: 32 * f, fontWeight: 800 }}>Good spelling and a smart logo give you very little to go on</div>
            </Card>
          )}
        </div>
      </AbsoluteFill>
    );
  }
  const flags = [
    { icon: "🎁", text: "Money by gift card", on: at(s, 5) + 1.6 },
    { icon: "⏰", text: "A deadline", on: at(s, 5) + 3.6 },
    { icon: "🤫", text: "Keep quiet", on: at(s, 5) + 5.4 },
  ];
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 4))}><Kicker size={32 * f} color={teal}>👀 Look at the request</Kicker></div>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 24 }}>
          {flags.map((x) =>
            t >= x.on - 0.2 ? (
              <Card key={x.text} style={{ padding: 22, background: blush, textAlign: "center", ...pop(t, x.on) }}>
                <div style={{ fontSize: 52 * f }}>{x.icon}</div>
                <div style={{ fontSize: 32 * f, fontWeight: 900, color: red, marginTop: 6 }}>{x.text}</div>
              </Card>
            ) : null,
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* 8. Save, report, block */
function Report({ t, mobile }: P) {
  const s = "report";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 2) - 0.1) {
    const acts = [
      { icon: "💾", text: "Save the messages", on: at(s, 0) },
      { icon: "🚩", text: "Report the advert to the job site", on: at(s, 0) + 1.6 },
      { icon: "⛔", text: "Block the account", on: at(s, 0) + 3.6 },
    ];
    return (
      <AbsoluteFill style={{ background: paper }}>
        <div style={stage(mobile)}>
          {acts.map((a) => (
            <Card key={a.text} style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 14, padding: 22, opacity: t >= a.on - 0.2 ? 1 : 0, ...(t >= a.on - 0.2 ? pop(t, a.on) : {}) }}>
              <span style={{ fontSize: 44 * f }}>{a.icon}</span>
              <span style={{ fontSize: 32 * f, fontWeight: 800 }}>{a.text}</span>
            </Card>
          ))}
          {t >= at(s, 1) - 0.2 && (
            <Card style={{ marginTop: 22, background: mint, ...pop(t, at(s, 1)) }}>
              <div style={{ fontSize: 24 * f, color: red, fontWeight: 800 }}>Already paid?</div>
              <div style={{ fontSize: 32 * f, fontWeight: 800, marginTop: 6 }}>📞 Contact the payment provider straight away</div>
            </Card>
          )}
        </div>
      </AbsoluteFill>
    );
  }
  const share = [
    { icon: "🪪", text: "Identity documents", on: at(s, 3) + 3.2 },
    { icon: "🔢", text: "Bank details", on: at(s, 3) + 4.8 },
    { icon: "💷", text: "Money", on: at(s, 3) + 5.8 },
  ];
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <Card style={{ display: "flex", alignItems: "center", gap: 18, ...pop(t, at(s, 2)) }}>
          <span style={{ fontSize: 52 * f }}>🤖</span>
          <span style={{ fontSize: 34 * f, fontWeight: 800 }}>You might meet a real automated assistant when applying for a job</span>
        </Card>
        {t >= at(s, 3) - 0.2 && (
          <>
            <div style={{ marginTop: 24, ...pop(t, at(s, 3)) }}><Kicker size={30 * f} color={violet}>Still check who’s behind it before sharing</Kicker></div>
            <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "repeat(3, 1fr)", gap: 14, marginTop: 18 }}>
              {share.map((x) =>
                t >= x.on - 0.2 ? (
                  <Card key={x.text} style={{ padding: 20, display: "flex", alignItems: "center", gap: 14, ...pop(t, x.on) }}>
                    <span style={{ fontSize: 40 * f }}>{x.icon}</span>
                    <span style={{ fontSize: 28 * f, fontWeight: 800 }}>{x.text}</span>
                  </Card>
                ) : null,
              )}
            </div>
          </>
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
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Imagine an exciting offer lands in your messages today.</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 36 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>Who would you ask to look at it with you before you acted?</div>
          )}
        </Card>
        {t >= at(s, 1) + 1 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["👪 Family", "🧑‍🤝‍🧑 A friend", "🤝 Someone you trust"].map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1) + 1.2 + i * 0.5) }}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function ThePerfectJobOffer({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/the-perfect-job-offer/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "advert" && <Advert {...local} />}
        {scene.id === "assistant" && <Assistant {...local} />}
        {scene.id === "fee" && <Fee {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="What should Sam do next?" />}
        {scene.id === "call" && <Call {...local} />}
        {scene.id === "search" && <Search {...local} />}
        {scene.id === "polish" && <Polish {...local} />}
        {scene.id === "report" && <Report {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
