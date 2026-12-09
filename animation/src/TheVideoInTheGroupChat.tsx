import React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import narration from "../../public/lessons/the-video-in-the-group-chat/narration.json";
import { Avatar, Bubble, ChoiceScreen, MayaIn } from "./chatKit";
import { Card, Check, Kicker, Office, beside, blush, cueStart, font, ink, lavender, mint, muted, paper, pop, ramp, red, stage, teal, violet, type P } from "./kit";
import { Person, type Look } from "./Person";

// Episode 3.3: The Video in the Group Chat. The presenter, the account and the
// app are all made up. No real person, channel, number or web address appears.
const at = cueStart(narration);
const presenter: Look = {
  skin: "#e3b896",
  shade: "#c99b7a",
  hair: "#8a3b2a",
  hairStyle: "bun",
  top: "#fff6dc",
  jacket: "#2f6f8f",
  jacketLine: "#255a74",
  trousers: "#2b3142",
};
const bello: Look = {
  skin: "#5e3b2a",
  shade: "#4c2f21",
  hair: "#c9c4bd",
  hairStyle: "short",
  top: "#e9f4f1",
  jacket: "#6b4f8f",
  jacketLine: "#573f76",
  trousers: "#2b3142",
  glasses: true,
  beard: true,
};
const belloColour = "#6b4f8f";

/** A made-up presenter in a video frame. Cropped to head and shoulders. */
function VideoFrame({ t, f, width, caption, fake = false, playing = true, stamp }: { t: number; f: number; width: number; caption?: string; fake?: boolean; playing?: boolean; stamp?: string }) {
  const h = width * 0.6;
  const pw = width * 0.62;
  return (
    <div style={{ position: "relative", width, height: h, borderRadius: 24, overflow: "hidden", background: "linear-gradient(160deg, #2c3a5e, #17243c)", flexShrink: 0 }}>
      <div style={{ position: "absolute", left: (width - pw) / 2, top: h * 0.08, width: pw, height: pw * 1.75 }}>
        <Person look={presenter} time={t} mood="smile" />
      </div>
      {caption && (
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 46 * f, background: "#000000aa", color: "#fff", borderRadius: 12, padding: "8px 14px", fontSize: 24 * f, fontWeight: 700, lineHeight: 1.3 }}>
          {caption}
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 34 * f, background: "#000000cc", display: "flex", alignItems: "center", gap: 12, padding: "0 14px", color: "#fff", fontSize: 18 * f, fontWeight: 800 }}>
        <span>{playing ? "❚❚" : "▶"}</span>
        <span style={{ flex: 1, height: 6, borderRadius: 3, background: "#ffffff44", position: "relative" }}>
          <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${playing ? (t * 3) % 100 : 0}%`, borderRadius: 3, background: "#fff" }} />
        </span>
        <span>0:42</span>
      </div>
      {fake && (
        <span style={{ position: "absolute", right: 16, top: 16, background: red, color: "#fff", fontWeight: 900, fontSize: 30 * f, padding: "6px 18px", borderRadius: 10, transform: "rotate(6deg)" }}>{stamp ?? "FAKE"}</span>
      )}
    </div>
  );
}
/** A group chat on a phone screen. */
function GroupChat({ children, f, style, title = "Community centre group 👥", sub = "48 members" }: { children: React.ReactNode; f: number; style?: React.CSSProperties; title?: string; sub?: string }) {
  return (
    <div style={{ background: ink, borderRadius: 44, padding: 14, boxShadow: "0 20px 50px #17243c33", ...style }}>
      <div style={{ background: "#fff", borderRadius: 32, overflow: "hidden" }}>
        <div style={{ background: "#e9f4ee", padding: "14px 22px", borderBottom: "2px solid #d5e8de" }}>
          <div style={{ fontSize: 28 * f, fontWeight: 800 }}>{title}</div>
          <div style={{ fontSize: 20 * f, color: muted, fontWeight: 700 }}>{sub}</div>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}
function ChatLine({ t, start, who, colour, children, f, right = false }: { t: number; start: number; who: string; colour: string; children: React.ReactNode; f: number; right?: boolean }) {
  if (t < start - 0.2) return null;
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginTop: 12, flexDirection: right ? "row-reverse" : "row", ...pop(t, start) }}>
      <Avatar name={who} colour={colour} />
      <div style={{ background: right ? lavender : "#f4f2ee", borderRadius: 20, padding: "10px 18px", maxWidth: "82%" }}>
        <div style={{ fontSize: 20 * f, color: muted, fontWeight: 700 }}>{who}</div>
        <div style={{ fontSize: 30 * f, fontWeight: 700, marginTop: 2 }}>{children}</div>
      </div>
    </div>
  );
}
function BelloIn({ t, mobile }: P) {
  return (
    <div style={{ position: "absolute", left: mobile ? 560 : 70, top: mobile ? 610 : 130, width: mobile ? 380 : 450, height: mobile ? 665 : 790 }}>
      <Person look={bello} time={t} hold={1} mood="thinking" />
    </div>
  );
}
const columns = (mobile: boolean): React.CSSProperties => ({ display: "flex", flexDirection: mobile ? "column" : "row", gap: 28, alignItems: mobile ? "stretch" : "flex-start" });

/* 1. The group chat */
function Buzz({ t, mobile }: P) {
  const s = "buzz";
  const f = mobile ? 0.86 : 1;
  const caption =
    t >= at(s, 4) - 0.1 ? "Spaces are limited. Sign up today." : t >= at(s, 2) + 2.2 ? "But this app doubled my savings in a month." : t >= at(s, 2) - 0.1 ? "I don’t usually talk about money." : undefined;
  const buzz = t < at(s, 1) ? Math.sin(t * 40) * 3 * (1 - ramp(t, at(s, 0) + 2.5, at(s, 0) + 3.5)) : 0;
  return (
    <AbsoluteFill style={{ background: "#eef6f3" }}>
      <div style={stage(mobile)}>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 20 }}>
          <div style={pop(t, at(s, 0))}><Kicker size={28 * f}>Wednesday morning</Kicker></div>
          <div style={pop(t, at(s, 0) + 1.2)}><Kicker size={28 * f} color={violet}>📳 The group chat won’t stop buzzing</Kicker></div>
        </div>
        <GroupChat f={f} style={{ transform: `translateX(${buzz}px)`, maxWidth: 1250 }}>
          {t < at(s, 1) - 0.2 ? (
            <>
              <ChatLine t={t} start={at(s, 0) + 0.6} who="Pat" colour={teal} f={f}>Morning all!</ChatLine>
              <ChatLine t={t} start={at(s, 0) + 1.6} who="Dev" colour="#e8a33d" f={f}>Who’s coming to quiz night?</ChatLine>
            </>
          ) : (
            <div style={{ ...columns(mobile), ...pop(t, at(s, 1)) }}>
              <VideoFrame t={t} f={f} width={mobile ? 540 : 560} caption={caption} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>Shared by a member · forwarded many times</div>
                <div style={{ fontSize: 32 * f, fontWeight: 800, marginTop: 8 }}>🎬 Well-known TV presenter</div>
                {t >= at(s, 3) - 0.2 && <div style={{ marginTop: 16, ...pop(t, at(s, 3)) }}><Kicker size={24 * f} color={muted}>👀 Straight into the camera</Kicker></div>}
                {t >= at(s, 4) - 0.2 && (
                  <div style={{ marginTop: 16, background: violet, color: "#fff", borderRadius: 999, padding: "12px 24px", fontSize: 28 * f, fontWeight: 900, display: "inline-block", ...pop(t, at(s, 4)) }}>
                    Sign up today ➤
                  </div>
                )}
              </div>
            </div>
          )}
        </GroupChat>
      </div>
    </AbsoluteFill>
  );
}

/* 2. Should I try it? */
function Replies({ t, mobile }: P) {
  const s = "replies";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 4) - 0.1) {
    return (
      <AbsoluteFill style={{ background: "#eef6f3" }}>
        <div style={stage(mobile)}>
          <GroupChat f={f} style={{ maxWidth: 1250 }}>
            <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
              <VideoFrame t={t} f={f * 0.7} width={mobile ? 260 : 300} playing={false} />
              <div style={{ fontSize: 26 * f, fontWeight: 800, color: muted }}>🎬 “This app doubled my savings…”</div>
            </div>
            <div style={pop(t, at(s, 0))}>
              <ChatLine t={t} start={at(s, 1)} who="Pat" colour={teal} f={f}>Is this real?</ChatLine>
              <ChatLine t={t} start={at(s, 2)} who="Joy" colour={red} f={f} right>I’ve seen her on television.</ChatLine>
              <ChatLine t={t} start={at(s, 3)} who="Dev" colour="#e8a33d" f={f}>Sending this to my brother.</ChatLine>
            </div>
          </GroupChat>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <>
      <Office tone="#f1eef8" />
      <BelloIn t={t} mobile={mobile} />
      <div style={beside(mobile)}>
        <div style={pop(t, at(s, 4))}><Kicker size={28 * f} color={belloColour}>♟ Mr Bello, chess club</Kicker></div>
        <GroupChat f={f} title="Mr Bello → Maya" sub="Private message" style={{ marginTop: 22, maxWidth: 760, ...pop(t, at(s, 4) + 0.8) }}>
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            <VideoFrame t={t} f={f * 0.6} width={200} playing={false} />
            <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>Forwarded video</div>
          </div>
          <ChatLine t={t} start={at(s, 5)} who="Mr Bello" colour={belloColour} f={f}>What do you think? Should I try it?</ChatLine>
        </GroupChat>
      </div>
    </>
  );
}

/* 4. Check it first */
function CheckIt({ t, mobile }: P) {
  const s = "check";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 3) - 0.1) {
    return (
      <>
        <Office />
        <MayaIn t={t} mobile={mobile} checking={1} />
        <div style={beside(mobile)}>
          <Bubble t={t} start={at(s, 0)} who="Maya" colour={violet} f={f}>Let’s check it first.</Bubble>
          {t >= at(s, 1) - 0.2 && (
            <Card style={{ marginTop: 24, maxWidth: 760, ...pop(t, at(s, 1)) }}>
              <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>The account that posted the video</div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 12 }}>
                <Avatar name="?" colour="#9aa1b3" />
                <span>
                  <span style={{ display: "block", fontSize: 32 * f, fontWeight: 800 }}>Daily Money Wins</span>
                  <span style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>New account · 3 posts</span>
                </span>
              </div>
            </Card>
          )}
          {t >= at(s, 2) - 0.2 && <div style={{ marginTop: 18, ...pop(t, at(s, 2)) }}><Kicker size={26 * f} color={red}>✗ No clear connection to the presenter</Kicker></div>}
        </div>
      </>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={pop(t, at(s, 3))}><Kicker size={28 * f} color={teal}>🔍 Maya finds the official page herself</Kicker></div>
        <Card style={{ marginTop: 22, ...pop(t, at(s, 3) + 0.8) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 90 * f, height: 90 * f, borderRadius: 999, overflow: "hidden", background: "#2c3a5e", position: "relative", flexShrink: 0 }}>
              <div style={{ position: "absolute", left: -10 * f, top: 4 * f, width: 110 * f, height: 192 * f }}>
                <Person look={presenter} time={t} mood="calm" />
              </div>
            </div>
            <span>
              <span style={{ display: "block", fontSize: 34 * f, fontWeight: 900 }}>The presenter <span style={{ color: teal }}>✓ Official page</span></span>
              <span style={{ fontSize: 22 * f, color: muted, fontWeight: 700 }}>Found by searching, not from the link in the chat</span>
            </span>
          </div>
          {t >= at(s, 4) - 0.2 && (
            <div style={{ marginTop: 22, background: "#fff4e0", border: "3px solid #e8a33d", borderRadius: 20, padding: "18px 22px", ...pop(t, at(s, 4)) }}>
              <div style={{ fontSize: 24 * f, color: "#9a6a10", fontWeight: 900 }}>⚠️ Pinned warning</div>
              {t >= at(s, 5) - 0.2 && (
                <div style={{ fontSize: 34 * f, fontWeight: 800, marginTop: 8, ...pop(t, at(s, 5)) }}>
                  “There’s a fake video of me promoting an investment app. Please don’t send money.”
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </AbsoluteFill>
  );
}

/* 5. A deepfake */
function Deepfake({ t, mobile }: P) {
  const s = "deepfake";
  const f = mobile ? 0.86 : 1;
  if (t < at(s, 4) - 0.1) {
    const fake = t >= at(s, 3) - 0.1;
    return (
      <AbsoluteFill style={{ background: paper }}>
        <div style={stage(mobile)}>
          <div style={columns(mobile)}>
            <div style={pop(t, at(s, 0))}>
              <VideoFrame t={t} f={f} width={mobile ? 700 : 640} caption="But this app doubled my savings in a month." fake={fake} stamp="DEEPFAKE" />
            </div>
            <div style={{ flex: 1 }}>
              {t >= at(s, 1) - 0.2 && <div style={{ ...pop(t, at(s, 1)) }}><Kicker size={28 * f} color={teal}>✓ The face looks familiar</Kicker></div>}
              {t >= at(s, 1) + 1.4 && <div style={{ marginTop: 14, ...pop(t, at(s, 1) + 1.6) }}><Kicker size={28 * f} color={teal}>✓ The voice sounds familiar</Kicker></div>}
              {t >= at(s, 2) - 0.2 && (
                <Card style={{ marginTop: 20, background: blush, ...pop(t, at(s, 2)) }}>
                  <div style={{ fontSize: 32 * f, fontWeight: 800 }}>But these are words she never said</div>
                </Card>
              )}
              {fake && (
                <div style={{ marginTop: 20, ...pop(t, at(s, 3)) }}>
                  <Kicker size={34 * f} color={red}>This is often called a deepfake</Kicker>
                </div>
              )}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#f6f1e6" }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 40 * f, fontWeight: 900, ...pop(t, at(s, 4)) }}>You might spot something odd</div>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: 16, marginTop: 20 }}>
          {[
            { icon: "👄", text: "The mouth might move strangely", on: at(s, 5) },
            { icon: "🔈", text: "The voice might sound flat", on: at(s, 5) + 1.8 },
          ].map((x) =>
            t >= x.on - 0.2 ? (
              <Card key={x.text} style={{ display: "flex", alignItems: "center", gap: 16, padding: 22, ...pop(t, x.on) }}>
                <span style={{ fontSize: 48 * f }}>{x.icon}</span>
                <span style={{ fontSize: 30 * f, fontWeight: 800 }}>{x.text}</span>
              </Card>
            ) : null,
          )}
        </div>
        {t >= at(s, 6) - 0.2 && (
          <Card style={{ marginTop: 20, background: blush, ...pop(t, at(s, 6)) }}>
            <div style={{ fontSize: 34 * f, fontWeight: 800 }}>But some fakes look and sound convincing</div>
          </Card>
        )}
        {t >= at(s, 7) - 0.2 && (
          <div style={{ marginTop: 20, ...pop(t, at(s, 7)) }}>
            <Kicker size={30 * f} color={teal}>You need more than a careful look at the face</Kicker>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 6. Please hold off */
function Share({ t, mobile }: P) {
  const s = "share";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: "#eef6f3" }}>
      <div style={stage(mobile)}>
        <GroupChat f={f} style={{ maxWidth: 1250 }}>
          <div style={{ ...pop(t, at(s, 0)), display: "flex", justifyContent: "flex-end" }}>
            <div style={{ background: "#fff4e0", border: "3px solid #e8a33d", borderRadius: 20, padding: "14px 20px", maxWidth: "82%" }}>
              <div style={{ fontSize: 20 * f, color: "#9a6a10", fontWeight: 900 }}>⚠️ Shared from the presenter’s official page</div>
              <div style={{ fontSize: 28 * f, fontWeight: 800, marginTop: 6 }}>“There’s a fake video of me promoting an investment app. Please don’t send money.”</div>
            </div>
          </div>
          <ChatLine t={t} start={at(s, 1)} who="Maya" colour={violet} f={f} right>Please hold off. She’s confirmed this video is fake.</ChatLine>
          <ChatLine t={t} start={at(s, 2) + 0.8} who="Maya" colour={violet} f={f} right>Thanks for asking, Mr Bello. Someone else might have been about to sign up too.</ChatLine>
        </GroupChat>
      </div>
    </AbsoluteFill>
  );
}

/* 7. Search with a screenshot */
function Reverse({ t, mobile }: P) {
  const s = "reverse";
  const f = mobile ? 0.86 : 1;
  return (
    <AbsoluteFill style={{ background: paper }}>
      <div style={stage(mobile)}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, flexWrap: mobile ? "wrap" : "nowrap" }}>
          <div style={{ ...pop(t, at(s, 0)) }}>
            <div style={{ fontSize: 22 * f, color: muted, fontWeight: 700, marginBottom: 8 }}>📸 Screenshot</div>
            <VideoFrame t={t} f={f * 0.7} width={mobile ? 300 : 340} playing={false} />
          </div>
          <div style={{ fontSize: 56 * f, fontWeight: 900, color: violet, opacity: ramp(t, at(s, 0) + 1, at(s, 0) + 1.6) }}>→</div>
          {t >= at(s, 1) - 0.2 && (
            <Card style={{ flex: 1, ...pop(t, at(s, 1)) }}>
              <div style={{ fontSize: 34 * f, fontWeight: 900 }}>🔍 Reverse image search</div>
              {t >= at(s, 2) + 1 && (
                <div style={{ marginTop: 16, display: "flex", gap: 14, alignItems: "center", background: lavender, borderRadius: 18, padding: 14, ...pop(t, at(s, 2) + 1.2) }}>
                  <VideoFrame t={t} f={f * 0.5} width={160} playing={false} />
                  <span>
                    <span style={{ display: "block", fontSize: 22 * f, color: muted, fontWeight: 700 }}>Appeared before</span>
                    <span style={{ fontSize: 26 * f, fontWeight: 800 }}>An older video, a completely different story</span>
                  </span>
                </div>
              )}
            </Card>
          )}
        </div>
        {t >= at(s, 3) - 0.2 && <div style={{ marginTop: 24, ...pop(t, at(s, 3)) }}><Kicker size={28 * f} color={muted}>It won’t always find an answer</Kicker></div>}
        {t >= at(s, 4) - 0.2 && (
          <Card style={{ marginTop: 18, background: mint, display: "flex", alignItems: "center", gap: 18, ...pop(t, at(s, 4)) }}>
            <span style={{ fontSize: 44 * f }}>✋</span>
            <span style={{ fontSize: 32 * f, fontWeight: 800 }}>Can’t confirm it? You can leave it unshared.</span>
          </Card>
        )}
      </div>
    </AbsoluteFill>
  );
}

/* 8. Before you pass it on */
function Before({ t, mobile }: P) {
  const s = "before";
  const f = mobile ? 0.86 : 1;
  const steps = [
    { text: "Ask where it came from", on: at(s, 0) + 1.6 },
    { text: "Check the person’s official page", on: at(s, 1) },
    { text: "Look for reliable reporting", on: at(s, 1) + 1.9 },
  ];
  return (
    <AbsoluteFill style={{ background: "#f3f0fa" }}>
      <div style={stage(mobile)}>
        <div style={{ fontSize: 42 * f, fontWeight: 900, ...pop(t, at(s, 0)) }}>Before you pass on a surprising post</div>
        <Card style={{ marginTop: 20, ...pop(t, at(s, 0) + 0.8) }}>
          {steps.map((x, i) => (
            <div key={x.text} style={{ display: "flex", alignItems: "center", gap: 16, marginTop: i ? 16 : 0, fontSize: 32 * f, fontWeight: 800, opacity: t >= x.on - 0.2 ? 1 : 0.25 }}>
              <Check on={t >= x.on} size={44 * f} />
              {x.text}
            </div>
          ))}
        </Card>
        {t >= at(s, 2) - 0.2 && (
          <Card style={{ marginTop: 18, background: blush, ...pop(t, at(s, 2)) }}>
            <div style={{ fontSize: 24 * f, color: red, fontWeight: 800 }}>Easy money? Act quickly?</div>
            <div style={{ fontSize: 32 * f, fontWeight: 800, marginTop: 6 }}>⏳ Take your time</div>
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
          <div style={{ fontSize: 42 * f, fontWeight: 900, marginTop: 8 }}>Think of something surprising you’ve seen in a group chat.</div>
          {t >= at(s, 1) - 0.2 && (
            <div style={{ fontSize: 36 * f, fontWeight: 800, color: violet, marginTop: 20, ...pop(t, at(s, 1)) }}>Where could you check it before forwarding it?</div>
          )}
        </Card>
        {t >= at(s, 1) + 0.6 && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 20 }}>
            {["✓ Official page", "📰 Reliable reporting", "🔍 Reverse image search"].map((x, i) => (
              <span key={x} style={{ background: lavender, borderRadius: 999, padding: "8px 20px", fontSize: 28 * f, fontWeight: 800, ...pop(t, at(s, 1) + 0.8 + i * 0.4) }}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
}

export function TheVideoInTheGroupChat({ mobile = false }: { mobile?: boolean }) {
  const { fps } = useVideoConfig(),
    t = useCurrentFrame() / fps;
  const scene = narration.scenes[Math.max(0, narration.scenes.findLastIndex((x) => x.start <= t))];
  const opacity = ramp(t, scene.start, scene.start + 0.3);
  const local = { t, mobile };
  return (
    <AbsoluteFill style={{ background: paper, fontFamily: font, color: ink, overflow: "hidden" }}>
      <Html5Audio src={staticFile("lessons/the-video-in-the-group-chat/narration.mp3")} />
      <AbsoluteFill style={{ opacity }}>
        {scene.id === "buzz" && <Buzz {...local} />}
        {scene.id === "replies" && <Replies {...local} />}
        {scene.id === "choice" && <ChoiceScreen {...local} start={at("choice", 0)} question="What would you tell him?" />}
        {scene.id === "check" && <CheckIt {...local} />}
        {scene.id === "deepfake" && <Deepfake {...local} />}
        {scene.id === "share" && <Share {...local} />}
        {scene.id === "reverse" && <Reverse {...local} />}
        {scene.id === "before" && <Before {...local} />}
        {scene.id === "turn" && <Turn {...local} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
