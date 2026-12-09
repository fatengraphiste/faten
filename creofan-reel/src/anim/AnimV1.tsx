import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame } from "remotion";
import { MixedText } from "../components";
import { OutroIcon } from "../outro/OutroIcon";
import "../theme";

// CREOFAN — « 5 animations de texte » (9:16). Voix : Faty, 4 parties mises bout à bout (39,9 s).
const FPS = 30;
const RED = "#f7322a", PINK = "#fa8985", BEIGE = "#fff5f5", CHAR = "#1A1A1A", WHITE = "#ffffff", GREY = "#9a9494", LG = "#e4e0e0";
const FONT = "Poppins, sans-serif";
const S = (x: number) => Math.round(x * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = (t: number, a: number, d: number, e = Easing.bezier(0.65, 0, 0.35, 1)) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: e });
const sp = (t: number, a: number, damping = 12, stiffness = 170) => (t < a ? 0 : spring({ frame: t - a, fps: FPS, config: { damping, stiffness, mass: 0.7 } }));
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const SH = "0 14px 40px rgba(26,26,26,0.14)";
const VOICE = "anim/voix.mp3";
const OUT = S(40.1);
export const ANIM1_TOTAL = OUT + 100;

// repères (secondes) issus des pauses de la voix
const SC = {
  hook: [0, 3.24], i1: [3.24, 5.95], i2: [5.95, 8.1], i3: [8.1, 9.55], i4: [9.55, 11.95], i5: [11.95, 18.2], i6: [18.2, 20.2], i7: [20.2, 22.5], i8: [22.5, 23.45],
  a1: [23.45, 25.65], a2: [25.65, 27.3], a3: [27.3, 28.95], a4: [28.95, 30.55], a5: [30.55, 32.18],
  p2: [32.18, 35.1], p3: [35.1, 37.6], p4: [37.6, 40.1],
} as const;
type K = keyof typeof SC;
const bgOf: Record<K, string> = { hook: RED, i1: BEIGE, i2: BEIGE, i3: BEIGE, i4: BEIGE, i5: BEIGE, i6: BEIGE, i7: BEIGE, i8: BEIGE, a1: BEIGE, a2: RED, a3: PINK, a4: CHAR, a5: BEIGE, p2: BEIGE, p3: BEIGE, p4: BEIGE };
const darkBg = (k: K) => bgOf[k] === RED || bgOf[k] === CHAR;

const Ar: React.FC<{ text: string; size: number; color?: string }> = ({ text, size, color = RED }) => <div dir="rtl"><MixedText text={text} size={size} color={color} style={{ whiteSpace: "nowrap" }} /></div>;
const Pill: React.FC<{ children: React.ReactNode; bg?: string; rot?: number; k?: number }> = ({ children, bg = RED, rot = -2.5, k = 1 }) => (
  <div style={{ backgroundColor: bg, borderRadius: 64, padding: "6px 52px 22px", transform: `rotate(${rot}deg) scale(${k})`, boxShadow: "0 14px 34px rgba(26,26,26,0.16)", display: "flex", flexDirection: "column", alignItems: "center" }}>{children}</div>
);
const Dots: React.FC<{ on: number; light?: boolean }> = ({ on, light }) => (
  <div style={{ display: "flex", gap: 16 }}>{[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ width: i === on ? 54 : 18, height: 18, borderRadius: 9, backgroundColor: i === on ? (light ? WHITE : RED) : light ? "rgba(255,255,255,0.35)" : LG }} />)}</div>
);
const Logo: React.FC<{ dark: boolean }> = ({ dark }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 112, display: "flex", justifyContent: "center", zIndex: 40 }}>
    <div style={{ width: 92, height: 92, borderRadius: 99, backgroundColor: dark ? WHITE : RED, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Img src={staticFile("outro/logo-creofan-icon.svg")} style={{ width: 70, height: 70, filter: dark ? "none" : "brightness(0) invert(1)" }} />
    </div>
  </div>
);
const Dotgrid: React.FC<{ c?: string }> = ({ c = "#ecd2d0" }) => <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(${c} 2.5px, transparent 2.5px)`, backgroundSize: "54px 54px", opacity: 0.8 }} />;
const Shutter: React.FC<{ t: number; s: number }> = ({ t, s }) => {
  const lf = t - (s - 9);
  if (lf < 0 || lf > 18) return null;
  return (<>{[RED, PINK, CHAR, WHITE].map((c, i) => {
    const q = lf - i * 2;
    const x = q < 8 ? interpolate(q, [0, 8], [-1100, 0], { ...clamp, easing: Easing.out(Easing.cubic) }) : interpolate(q, [8, 16], [0, 1100], { ...clamp, easing: Easing.in(Easing.cubic) });
    return <div key={i} style={{ position: "absolute", left: x, top: i * 480, width: 1080, height: 480, backgroundColor: c, zIndex: 60 }} />;
  })}</>);
};

// ─────────────── HOOK : compte à rebours 3 s ───────────────
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const num = t < S(0.45) ? 3 : t < S(0.85) ? 2 : 1;
  const base = num === 3 ? 0 : num === 2 ? S(0.45) : S(0.85);
  const k = sp(t, base, 9);
  const ring = ease(t, 2, S(1.13), Easing.linear);
  const a = sp(t, S(1.55), 9), b = sp(t, S(2.25), 9);
  const shake = Math.sin(t * 13) * 5 * Math.max(0, 1 - (t - S(2.25)) / 12);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <circle cx={540} cy={760} r={250} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={18} />
        <circle cx={540} cy={760} r={250} fill="none" stroke={WHITE} strokeWidth={18} strokeLinecap="round" strokeDasharray={2 * Math.PI * 250} strokeDashoffset={2 * Math.PI * 250 * ring} transform="rotate(-90 540 760)" opacity={t < S(1.4) ? 1 : 0.35} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 760 - 170, display: "flex", justifyContent: "center", fontFamily: FONT, fontWeight: 900, fontSize: 340, color: WHITE, lineHeight: 1, transform: `scale(${t < S(1.4) ? 0.6 + 0.4 * k : 0.7})`, opacity: t < S(1.4) ? 1 : 0.2 }}>{num}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1130, display: "flex", justifyContent: "center", gap: 26, transform: `translateX(${shake}px)` }}>
        <div style={{ transform: `scale(${a})` }}><Pill bg={WHITE}><Ar text="تشدّو" size={110} /></Pill></div>
        <div style={{ transform: `scale(${b})` }}><Pill bg={CHAR}><Ar text="تخسرو" size={110} color={WHITE} /></Pill></div>
      </div>
    </div>
  );
};

// ─────────────── INTRO ───────────────
const I1: React.FC<{ t: number }> = ({ t }) => {
  const a = S(3.24);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 90, top: 330, width: 900, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
        {Array.from({ length: 12 }).map((_, i) => { const q = sp(t, a + 2 + i * 3, 12); return (
          <div key={i} style={{ height: 200, borderRadius: 26, backgroundColor: "#e6e1e1", padding: 22, transform: `scale(${q})` }}>
            <div style={{ height: 18, width: "80%", borderRadius: 9, backgroundColor: "#cfc9c9" }} /><div style={{ marginTop: 14, height: 18, width: "55%", borderRadius: 9, backgroundColor: "#cfc9c9" }} /><div style={{ marginTop: 14, height: 18, width: "70%", borderRadius: 9, backgroundColor: "#cfc9c9" }} />
          </div>); })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1100, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 10)})` }}><Pill><Ar text="نفس المحتوى" size={104} color={WHITE} /></Pill></div>
    </div>
  );
};
const I2: React.FC<{ t: number }> = ({ t }) => {
  const a = S(5.95);
  const z = ease(t, a + 4, 28, Easing.out(Easing.cubic));
  const mag = sp(t, a + 18, 11);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 540 - 380, top: 380, width: 760, height: 560, borderRadius: 54, backgroundColor: WHITE, boxShadow: SH, overflow: "hidden", transform: `scale(${0.9 + 0.1 * sp(t, a)})` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, display: "flex", justifyContent: "center", fontFamily: FONT, fontWeight: 900, fontSize: 300 * (0.7 + 0.5 * z), color: CHAR, letterSpacing: -8 }}>Aa<span style={{ color: RED }}>.</span></div>
      </div>
      <div style={{ position: "absolute", left: 540 + 120, top: 680, width: 230 * mag, height: 230 * mag, borderRadius: "50%", border: `14px solid ${RED}`, backgroundColor: "rgba(247,50,42,0.08)", transform: "translate(-50%,-50%)" }}>
        <div style={{ position: "absolute", left: "70%", top: "88%", width: 90, height: 16, borderRadius: 8, backgroundColor: RED, transform: "rotate(45deg)", transformOrigin: "0 50%" }} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1100, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 8)})` }}><Pill><Ar text="التفاصيل الصغيرة" size={96} color={WHITE} /></Pill></div>
    </div>
  );
};
const I3: React.FC<{ t: number }> = ({ t }) => {
  const a = S(8.1);
  const k = sp(t, a);
  const st = ease(t, a + 14, 10);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 520, display: "flex", justifyContent: "center", transform: `scale(${0.8 + 0.2 * k})`, opacity: k }}>
        <div style={{ position: "relative", fontFamily: FONT, fontWeight: 900, fontSize: 220, color: GREY, letterSpacing: -6 }}>WHAT<div style={{ position: "absolute", left: -20, top: 118, height: 18, width: `${st * 108}%`, backgroundColor: RED, borderRadius: 9 }} /></div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 4)})` }}><Pill bg={WHITE}><Ar text="شنوّة تكتب" size={100} /></Pill></div>
    </div>
  );
};
const I4: React.FC<{ t: number }> = ({ t }) => {
  const a = S(9.55);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 440, display: "flex", justifyContent: "center", gap: 6, perspective: 1200 }}>
        {"HOW".split("").map((c, i) => { const q = sp(t, a + 2 + i * 4, 8); return <div key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 340, color: RED, lineHeight: 1, transform: `rotateX(${(1 - q) * 180}deg) scale(${0.6 + 0.4 * q})`, opacity: Math.min(1, q * 2) }}>{c}</div>; })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 10)})` }}><Pill><Ar text="كيفاش تقدّم" size={104} color={WHITE} /></Pill></div>
    </div>
  );
};
const PhoneFrame: React.FC<{ children: React.ReactNode; k: number }> = ({ children, k }) => (
  <div style={{ position: "absolute", left: 540 - 230, top: 360, width: 460, height: 780, borderRadius: 70, backgroundColor: CHAR, padding: 16, transform: `scale(${0.9 + 0.1 * k})`, opacity: k, boxShadow: SH }}>
    <div style={{ width: "100%", height: "100%", borderRadius: 56, backgroundColor: BEIGE, overflow: "hidden", position: "relative" }}>{children}</div>
  </div>
);
const I5: React.FC<{ t: number }> = ({ t }) => {
  const a = S(11.95), b2 = S(14.2), b3 = S(16.3);
  const demo = ["Flip", "Bounce", "Liquid", "Glitch", "3D"];
  const idx = Math.floor(Math.max(0, t - b2) / 5) % 5;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {t < b2 ? (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 390, display: "flex", justifyContent: "center", fontFamily: FONT, fontWeight: 900, fontSize: 560, color: RED, lineHeight: 1, transform: `scale(${0.5 + 0.5 * sp(t, a + 2, 8)})` }}>5</div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 1060, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 10)})` }}><Pill><div dir="ltr" style={{ fontFamily: FONT, fontWeight: 800, fontSize: 80, color: WHITE, whiteSpace: "nowrap" }}>animations de texte</div></Pill></div>
        </>
      ) : (
        <>
          <PhoneFrame k={sp(t, b2, 14)}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 110, color: RED, transform: `rotate(${Math.sin(t / 3) * (t < b3 ? 6 : 0)}deg) scale(${1 + 0.06 * Math.sin(t / 2)})` }}>{demo[idx]}</div>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, display: "flex", justifyContent: "center" }}><Dots on={idx} /></div>
          </PhoneFrame>
          <div style={{ position: "absolute", left: 0, right: 0, top: 1190, display: "flex", justifyContent: "center", transform: `scale(${sp(t, b2 + 6)})` }}>
            <Pill>{t < b3 ? <Ar text="طريقة عرض النصوص" size={84} color={WHITE} /> : <div style={{ display: "flex", gap: 22, alignItems: "center" }}><Ar text="متاعكم" size={88} color={WHITE} /><span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 84, color: WHITE }}>vidéo</span></div>}</Pill>
          </div>
        </>
      )}
    </div>
  );
};
const I6: React.FC<{ t: number }> = ({ t }) => {
  const a = S(18.2);
  const rot = ease(t, a + 8, 18, Easing.inOut(Easing.cubic)) * 180;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 1400 }}>
      <div style={{ position: "absolute", left: 540 - 300, top: 420, width: 600, height: 520, transform: `rotateY(${rot}deg) scale(${0.85 + 0.15 * sp(t, a)})`, transformStyle: "preserve-3d" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 60, backgroundColor: LG, backfaceVisibility: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 800, fontSize: 70, color: GREY }}>Attendu</div>
        <div style={{ position: "absolute", inset: 0, borderRadius: 60, backgroundColor: RED, backfaceVisibility: "hidden", transform: "rotateY(180deg)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 900, fontSize: 80, color: WHITE }}>Surprise</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1100, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 6)})` }}><Pill><Ar text="تقلب التوقعات" size={100} color={WHITE} /></Pill></div>
    </div>
  );
};
const I7: React.FC<{ t: number }> = ({ t }) => {
  const a = S(20.2);
  const letters = "LETTERS".split("");
  const eye = interpolate(t, [a + 8, a + S(1.7)], [0, letters.length - 1], clamp);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 540, display: "flex", justifyContent: "center", gap: 8 }}>
        {letters.map((c, i) => { const hl = Math.abs(eye - i) < 0.6; return <div key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 150, color: hl ? RED : CHAR, transform: `translateY(${hl ? -26 : 0}px) scale(${hl ? 1.18 : 1})`, opacity: sp(t, a + i * 2) }}>{c}</div>; })}
      </div>
      <div style={{ position: "absolute", left: 130 + (eye + 0.5) * 112 - 60, top: 400, opacity: ease(t, a + 6, 6) }}>
        <svg width={130} height={90} viewBox="0 0 24 16"><path d="M1 8C4 2.5 8 1 12 1s8 1.5 11 7c-3 5.5-7 7-11 7S4 13.5 1 8z" fill={WHITE} stroke={CHAR} strokeWidth={1.2} /><circle cx={12} cy={8} r={3.6} fill={RED} /><circle cx={12} cy={8} r={1.4} fill={CHAR} /></svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1000, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 8)})` }}><Pill><Ar text="كل حرف" size={108} color={WHITE} /></Pill></div>
    </div>
  );
};
const I8: React.FC<{ t: number }> = ({ t }) => {
  const a = S(22.5);
  const k = sp(t, a, 9);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, display: "flex", justifyContent: "center", alignItems: "center", gap: 20, transform: `translateX(${(1 - k) * -200}px)`, opacity: k }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 200, color: RED }}>GO</div>
        <svg width={220} height={140} viewBox="0 0 24 16" fill="none" stroke={RED} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M2 8h18M14 2l6 6-6 6" /></svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", opacity: ease(t, a + 8, 8) }}><Dots on={-1} /></div>
    </div>
  );
};

// ─────────────── LES 5 ANIMATIONS ───────────────
const WORD = "CREOFAN".split("");
const NAMES = ["Flip & Rotate", "Elastic Bounce", "Liquid Morph", "Glitch Burst", "3D Extrusion"];
const Label: React.FC<{ f: number; n: number; dark: boolean }> = ({ f, n, dark }) => {
  const k = sp(f, 0, 9);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", justifyContent: "center", transform: `scale(${k})`, opacity: k }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, backgroundColor: dark ? WHITE : RED, borderRadius: 999, padding: "10px 46px 10px 14px" }}>
        <div style={{ width: 76, height: 76, borderRadius: 99, backgroundColor: dark ? RED : WHITE, color: dark ? WHITE : RED, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 900, fontSize: 44 }}>{n + 1}</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 62, color: dark ? RED : WHITE, whiteSpace: "nowrap" }}>{NAMES[n]}</div>
      </div>
    </div>
  );
};
const FS = 170;
const wordBase: React.CSSProperties = { fontFamily: FONT, fontWeight: 900, fontSize: FS, lineHeight: 1, letterSpacing: -4, whiteSpace: "nowrap" };

const A1: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 800, display: "flex", justifyContent: "center", perspective: 900 }}>
    {WORD.map((c, i) => { const q = sp(f, 6 + i * 3, 9, 150); return <div key={i} style={{ ...wordBase, color: RED, transform: `rotateX(${(1 - q) * 200}deg) rotateZ(${(1 - q) * (i % 2 ? 40 : -40)}deg) scale(${0.5 + 0.5 * q})`, opacity: Math.min(1, q * 3) }}>{c}</div>; })}
  </div>
);
const A2: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 800, display: "flex", justifyContent: "center" }}>
    {WORD.map((c, i) => {
      const q = f < 6 + i * 3 ? 0 : spring({ frame: f - 6 - i * 3, fps: FPS, config: { damping: 5, stiffness: 160, mass: 0.8 } });
      const dev = q - 1;
      return <div key={i} style={{ ...wordBase, color: WHITE, transform: `translateY(${(1 - q) * -900}px) scale(${1 - dev * 0.3}, ${1 + dev * 0.6})`, transformOrigin: "50% 100%", opacity: f < 6 + i * 3 ? 0 : 1 }}>{c}</div>;
    })}
  </div>
);
const A3: React.FC<{ f: number }> = ({ f }) => {
  const p = ease(f, 3, 34, Easing.out(Easing.cubic));
  const disp = 120 * Math.pow(1 - p, 2), blur = 16 * (1 - p), freq = 0.012 + 0.01 * (1 - p), ls = -90 * (1 - p) - 4;
  const wob = f > 40 ? Math.sin(f / 5) * 3 : 0;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 780, display: "flex", justifyContent: "center" }}>
      <svg width={0} height={0}><defs>
        <filter id="liq" x="-20%" y="-60%" width="140%" height="220%">
          <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={2} seed={4 + Math.floor(f / 3)} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={disp + wob} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={blur} result="b" />
          <feColorMatrix in="b" type="matrix" values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${blur > 0.6 ? 26 : 1} ${blur > 0.6 ? -10 : 0}`} />
        </filter></defs></svg>
      <div style={{ ...wordBase, color: WHITE, letterSpacing: ls, filter: "url(#liq)", transform: `scale(${0.8 + 0.2 * p})`, opacity: Math.min(1, f / 4) }}>CREOFAN</div>
    </div>
  );
};
const A4: React.FC<{ f: number }> = ({ f }) => {
  const burst = f < 34;
  const r = (n: number) => rnd(f * 7 + n);
  const vis = f < 2 ? 0 : burst ? (r(1) > 0.18 ? 1 : 0.15) : 1;
  const jit = (n: number, amp: number) => (burst ? (r(n) - 0.5) * 2 * amp * (1 - f / 38) : f % 36 < 3 ? (r(n) - 0.5) * 20 : 0);
  const slices = burst || f % 36 < 3 ? [0, 1, 2, 3].map((i) => ({ top: r(10 + i) * 80, h: 6 + r(20 + i) * 22, dx: (r(30 + i) - 0.5) * 120 })) : [];
  const layer = (color: string, dx: number, key: string) => <div key={key} style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "center", ...wordBase, color, transform: `translate(${dx}px, ${jit(5, 8) * 0.4}px)`, mixBlendMode: "screen" }}>CREOFAN</div>;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 800, height: FS, opacity: vis }}>
      {layer(RED, jit(2, 46) - 8, "r")}{layer(PINK, jit(3, 46) + 8, "p")}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "center", ...wordBase, color: WHITE, transform: `translate(${jit(4, 14)}px, 0)` }}>CREOFAN</div>
      {slices.map((s, i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: `${s.top}%`, height: s.h, overflow: "hidden", transform: `translateX(${s.dx}px)` }}><div style={{ position: "absolute", left: 0, right: 0, top: `${-s.top * (FS / 100)}px`, display: "flex", justifyContent: "center", ...wordBase, color: i % 2 ? RED : WHITE }}>CREOFAN</div></div>)}
      {burst ? <div style={{ position: "absolute", left: 0, right: 0, top: r(40) * FS, height: 4, backgroundColor: "rgba(255,255,255,0.5)" }} /> : null}
    </div>
  );
};
const A5: React.FC<{ f: number }> = ({ f }) => {
  const depth = Math.round(30 * ease(f, 2, 22, Easing.out(Easing.cubic)));
  const ry = interpolate(f, [0, 48], [-75, -24], { ...clamp, easing: Easing.out(Easing.cubic) }) + (f > 48 ? Math.sin(f / 10) * 3 : 0);
  const rx = 14;
  const layers = Array.from({ length: depth + 1 });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 760, display: "flex", justifyContent: "center", perspective: 1100 }}>
      <div style={{ position: "relative", transformStyle: "preserve-3d", transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, height: FS, width: 940 }}>
        {layers.map((_, i) => {
          const z = -i * 3.4;
          const t = i / Math.max(1, depth);
          const col = i === 0 ? RED : `rgb(${Math.round(60 + 40 * (1 - t))},${Math.round(20 + 10 * (1 - t))},${Math.round(20 + 10 * (1 - t))})`;
          return <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "center", ...wordBase, color: i === 0 ? RED : col, transform: `translateZ(${-z * -1}px)`, opacity: f < 1 ? 0 : 1 }}>CREOFAN</div>;
        }).reverse()}
      </div>
    </div>
  );
};
const AnimSlot: React.FC<{ t: number; k: "a1" | "a2" | "a3" | "a4" | "a5"; n: number }> = ({ t, k, n }) => {
  const f = t - S(SC[k][0]);
  const dark = darkBg(k);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Label f={f} n={n} dark={dark} />
      {n === 0 ? <A1 f={f} /> : n === 1 ? <A2 f={f} /> : n === 2 ? <A3 f={f} /> : n === 3 ? <A4 f={f} /> : <A5 f={f} />}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1210, display: "flex", justifyContent: "center" }}><Dots on={n} light={dark} /></div>
    </div>
  );
};

// ─────────────── CONCLUSION ───────────────
const P2: React.FC<{ t: number }> = ({ t }) => {
  const a = S(32.18);
  const d0 = a + S(0.9);
  const draw = ease(t, d0, S(1.4), Easing.inOut(Easing.cubic));
  const head = ease(t, d0, S(1.8), Easing.linear);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 90, top: 400, width: 900, height: 560, borderRadius: 50, backgroundColor: CHAR, boxShadow: SH, overflow: "hidden", transform: `scale(${0.92 + 0.08 * sp(t, a)})` }}>
        <svg width={900} height={560} viewBox="0 0 900 560" style={{ position: "absolute", left: 0, top: 0 }}>
          {[1, 2, 3].map((i) => <line key={i} x1={60} x2={840} y1={i * 120 + 40} y2={i * 120 + 40} stroke="#333" strokeWidth={2} />)}
          <path d="M 70 460 C 250 460 280 120 450 120 S 650 440 830 90" fill="none" stroke={RED} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
          {[[70, 460], [450, 120], [830, 90]].map(([x, y], i) => <rect key={i} x={x - 16} y={y - 16} width={32} height={32} fill={WHITE} transform={`rotate(45 ${x} ${y})`} opacity={draw > i * 0.45 ? 1 : 0} />)}
          <line x1={70 + head * 760} x2={70 + head * 760} y1={30} y2={530} stroke={WHITE} strokeWidth={4} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1040, display: "flex", justifyContent: "center", gap: 24 }}>
        <div style={{ transform: `scale(${sp(t, a + S(1.0))})` }}><Pill bg={WHITE}><div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 86, color: RED }}>timing</div></Pill></div>
        <div style={{ transform: `scale(${sp(t, a + S(1.9))})` }}><Pill><div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 86, color: WHITE }}>motion</div></Pill></div>
      </div>
    </div>
  );
};
const P3: React.FC<{ t: number }> = ({ t }) => {
  const a = S(35.1);
  const txt = "Votre texte parle tout seul.";
  const n = Math.floor(interpolate(t, [a + 6, a + S(1.8)], [0, txt.length], clamp));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 90, top: 420, width: 900, minHeight: 380, borderRadius: 60, backgroundColor: WHITE, boxShadow: SH, padding: "56px 56px", transform: `scale(${0.92 + 0.08 * sp(t, a)})` }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 84, lineHeight: 1.12, color: CHAR }}>{txt.slice(0, n)}<span style={{ display: "inline-block", width: 8, height: 78, marginLeft: 6, backgroundColor: Math.floor(t / 8) % 2 ? "transparent" : RED, verticalAlign: "middle" }} /></div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", gap: 10, alignItems: "flex-end", height: 160 }}>
        {Array.from({ length: 19 }).map((_, i) => <div key={i} style={{ width: 22, borderRadius: 11, backgroundColor: i % 3 === 0 ? RED : PINK, height: 30 + 110 * Math.abs(Math.sin(t / 4 + i * 0.8)) * ease(t, a + 8, 10) }} />)}
      </div>
    </div>
  );
};
const P4: React.FC<{ t: number }> = ({ t }) => {
  const a = S(37.6);
  const k = sp(t, a + 2, 10);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 90, width: 900, top: 380, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 96, lineHeight: 1.08, color: CHAR, transform: `scale(${0.85 + 0.15 * k})`, opacity: k }}>Laquelle <span style={{ color: RED }}>connaissiez</span>-vous ?</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center", gap: 18 }}>
        {[1, 2, 3, 4, 5].map((n, i) => { const q = sp(t, a + 10 + i * 4, 11); const on = Math.floor((t - a - 12) / 9) % 5 === i && t > a + 12; return <div key={n} style={{ width: 150, height: 150, borderRadius: 44, backgroundColor: on ? RED : WHITE, border: `5px solid ${RED}`, color: on ? WHITE : RED, fontFamily: FONT, fontWeight: 900, fontSize: 84, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${q * (on ? 1.1 : 1)})`, boxShadow: SH }}>{n}</div>; })}
      </div>
      <div dir="rtl" style={{ position: "absolute", left: 0, right: 0, top: 1130, display: "flex", justifyContent: "center", opacity: ease(t, a + 30, 10) }}><Pill><Ar text="كنت تعرف وحدة منهم؟" size={84} color={WHITE} /></Pill></div>
    </div>
  );
};

const COMPS: Partial<Record<K, React.FC<{ t: number }>>> = { hook: Hook, i1: I1, i2: I2, i3: I3, i4: I4, i5: I5, i6: I6, i7: I7, i8: I8, p2: P2, p3: P3, p4: P4 };
const ORDER = Object.keys(SC) as K[];
const BOUNDS = ORDER.slice(1).map((k) => SC[k][0]);

export const AnimV1: React.FC = () => {
  const t = useCurrentFrame();
  const inOutro = t >= OUT;
  const cur = ORDER.find((k) => t >= S(SC[k][0]) && t < S(SC[k][1])) ?? "p4";
  const Cmp = COMPS[cur];
  const slot = ["a1", "a2", "a3", "a4", "a5"].indexOf(cur);
  return (
    <AbsoluteFill style={{ backgroundColor: inOutro ? RED : bgOf[cur], overflow: "hidden" }}>
      {!inOutro ? (<>
        {!darkBg(cur) ? <Dotgrid /> : null}
        <Logo dark={darkBg(cur)} />
        {Cmp ? <Cmp t={t} /> : null}
        {slot >= 0 ? <AnimSlot t={t} k={cur as "a1"} n={slot} /> : null}
        {BOUNDS.map((b) => <Shutter key={b} t={t} s={S(b)} />)}
      </>) : (
        <AbsoluteFill style={{ backgroundColor: RED }}><OutroIcon f={t - OUT} fg={WHITE} bg="transparent" size={460} cy={860} /></AbsoluteFill>
      )}
      <Audio src={staticFile(VOICE)} />
      <Audio src={staticFile("anim/music.mp3")} volume={(f) => interpolate(f, [0, 20, ANIM1_TOTAL - 45, ANIM1_TOTAL], [0, 0.16, 0.16, 0], clamp)} />
      {BOUNDS.map((b) => <Sequence key={"w" + b} from={S(b) - 9} durationInFrames={18}><Audio src={staticFile("habouba/sfx-whoosh.wav")} volume={0.22} /></Sequence>)}
      {(["a1", "a2", "a3", "a4", "a5"] as const).map((k) => <Sequence key={"b" + k} from={S(SC[k][0]) + 2} durationInFrames={20}><Audio src={staticFile(k === "a4" ? "habouba/sfx-click.wav" : k === "a2" ? "habouba/sfx-boing.wav" : "cc/pop.wav")} volume={0.4} /></Sequence>)}
      <Sequence from={0} durationInFrames={20}><Audio src={staticFile("habouba/sfx-boom.wav")} volume={0.4} /></Sequence>
    </AbsoluteFill>
  );
};
void PINK; void CHAR;

// Couverture Reel (9:16) — zone centrale
export const CoverAnim: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: BEIGE, overflow: "hidden" }}>
    <Dotgrid />
    <Logo dark={false} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 420, display: "flex", justifyContent: "center", fontFamily: FONT, fontWeight: 900, fontSize: 620, lineHeight: 1, color: RED, letterSpacing: -20, transform: "rotate(-4deg)" }}>5</div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1130, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
      <Pill><div dir="ltr" style={{ fontFamily: FONT, fontWeight: 800, fontSize: 88, color: WHITE, whiteSpace: "nowrap" }}>animations de texte</div></Pill>
      <Pill bg={WHITE} rot={1.5}><Ar text="تفرّق فيديو ماركتكم" size={84} /></Pill>
    </div>
  </AbsoluteFill>
);
