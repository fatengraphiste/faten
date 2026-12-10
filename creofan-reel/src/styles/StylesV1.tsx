import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame } from "remotion";
import { MixedText } from "../components";
import { OutroIcon } from "../outro/OutroIcon";
import "../theme";

// CREOFAN — « les styles d'images » (9:16). On part d'une photo fixe (tabouret rouge sur fond rouge) ;
// à chaque style cité par la voix, l'image se transforme dans le style en question.
const FPS = 30;
const RED = "#f7322a", PINK = "#fa8985", BEIGE = "#fff5f5", CHAR = "#1A1A1A", WHITE = "#ffffff";
const FONT = "Poppins, sans-serif";
const S = (x: number) => Math.round(x * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = (t: number, a: number, d: number, e = Easing.bezier(0.65, 0, 0.35, 1)) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: e });
const sp = (t: number, a: number, damping = 12) => (t < a ? 0 : spring({ frame: t - a, fps: FPS, config: { damping, stiffness: 170, mass: 0.7 } }));
const SH = "0 14px 40px rgba(26,26,26,0.25)";
const VOICE = "styles/voix-all.mp3";
const OUT = S(32.4);
export const STYLES1_TOTAL = OUT + 100;

type St = { key: string; img: string; name: string; at: number; end: number };
const STYLES: St[] = [
  { key: "vector", img: "styles/vector.jpg", name: "Illustration vectorielle", at: 14.82, end: 16.7 },
  { key: "pencil", img: "styles/pencil.jpg", name: "Croquis au crayon", at: 16.7, end: 18.2 },
  { key: "3d", img: "styles/render3d.jpg", name: "Illustration 3D", at: 18.2, end: 20.01 },
  { key: "aq", img: "styles/aquarelle.jpg", name: "Aquarelle", at: 20.01, end: 21.25 },
  { key: "paper", img: "styles/papercut.jpg", name: "Paper Cut", at: 21.25, end: 22.47 },
];
const PHOTO = "styles/photo.jpg";
const CX = 540, CY = 1150;

const Ar: React.FC<{ text: string; size: number; color?: string }> = ({ text, size, color = RED }) => <div dir="rtl"><MixedText text={text} size={size} color={color} style={{ whiteSpace: "nowrap" }} /></div>;
const Pill: React.FC<{ children: React.ReactNode; bg?: string; rot?: number; k?: number }> = ({ children, bg = WHITE, rot = -2, k = 1 }) => (
  <div style={{ backgroundColor: bg, borderRadius: 60, padding: "6px 50px 20px", transform: `rotate(${rot}deg) scale(${k})`, boxShadow: SH, display: "flex", flexDirection: "column", alignItems: "center" }}>{children}</div>
);
const Logo: React.FC = () => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 112, display: "flex", justifyContent: "center", zIndex: 40 }}>
    <div style={{ width: 92, height: 92, borderRadius: 99, backgroundColor: WHITE, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 20px rgba(0,0,0,0.2)" }}>
      <Img src={staticFile("outro/logo-creofan-icon.svg")} style={{ width: 70, height: 70 }} />
    </div>
  </div>
);
const Cover: React.FC<{ src: string; zoom?: number }> = ({ src, zoom = 1 }) => (
  <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}><Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", transform: `scale(${zoom})`, transformOrigin: `${CX}px ${CY}px` }} /></div>
);


// ─────── 0 → 6 s : galerie 3D — la caméra traverse un nuage d'images de styles différents (réf. Pinterest) ───────
const G_END = 6.09;
const GCARDS: { src: string; ar: number; x: number; y: number; z: number; ry: number; rz: number; w: number }[] = [
  { src: "styles/ref-flat.jpg", ar: 0.75, x: -420, y: -520, z: -600, ry: 14, rz: -5, w: 460 },
  { src: "styles/ref-tunisie.jpg", ar: 0.657, x: 430, y: -380, z: -900, ry: -16, rz: 4, w: 430 },
  { src: "styles/ref-paper1.jpg", ar: 0.56, x: -380, y: 430, z: -1300, ry: 12, rz: 5, w: 400 },
  { src: "styles/ref-paper2.jpg", ar: 0.563, x: 410, y: 520, z: -1700, ry: -12, rz: -4, w: 400 },
  { src: "styles/ref-kilim.jpg", ar: 0.667, x: -430, y: -300, z: -2100, ry: 16, rz: 3, w: 430 },
  { src: "styles/ref-aquarelle.jpg", ar: 0.667, x: 360, y: -520, z: -2500, ry: -14, rz: -6, w: 430 },
  { src: "styles/ref-3d.jpg", ar: 1, x: -340, y: 260, z: -2900, ry: 10, rz: 6, w: 420 },
  { src: "styles/ref-anime1.jpg", ar: 0.667, x: 440, y: 160, z: -3200, ry: -10, rz: -3, w: 430 },
  { src: "styles/ref-anime2.jpg", ar: 0.563, x: -400, y: -560, z: -3500, ry: 12, rz: 4, w: 400 },
  // plan lointain (reprises) pour garder le champ vivant
  { src: "styles/ref-anime2.jpg", ar: 0.563, x: 330, y: 380, z: -1000, ry: -18, rz: 7, w: 380 },
  { src: "styles/ref-paper2.jpg", ar: 0.563, x: -300, y: -120, z: -1900, ry: 18, rz: -7, w: 380 },
  { src: "styles/ref-flat.jpg", ar: 0.75, x: 300, y: -60, z: -2700, ry: -14, rz: 5, w: 420 },
  { src: "styles/ref-tunisie.jpg", ar: 0.657, x: 0, y: 560, z: -3300, ry: 8, rz: -4, w: 420 },
  { src: "styles/ref-kilim.jpg", ar: 0.667, x: 90, y: -480, z: -3700, ry: -8, rz: 5, w: 420 },
];
const ZP = 3800;
const Gallery: React.FC<{ t: number }> = ({ t }) => {
  const T = S(4.9);   // la caméra s'arrête sur la photo ; les cartes restantes sortent de l'écran ensuite
  const p = interpolate(t, [0, T], [0, 1], { ...clamp, easing: Easing.bezier(0.45, 0.05, 0.25, 1) });
  const camZ = ZP * p;
  const sway = 1 - ease(t, T - 30, 30);
  const camX = Math.sin(t / 22) * 70 * sway, camY = Math.cos(t / 31) * 45 * sway, camR = Math.sin(t / 40) * 2.2 * sway;
  const photoR = 34 * (1 - ease(t, T - 24, 24));
  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: BEIGE, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(#ecd2d0 2.5px, transparent 2.5px)", backgroundSize: "54px 54px", opacity: 0.8 }} />
      <div style={{ position: "absolute", inset: 0, perspective: 1000, perspectiveOrigin: "50% 50%" }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `translate(${-camX}px, ${-camY}px) rotateZ(${camR}deg)` }}>
          {GCARDS.map((c, i) => {
            const d = c.z + camZ;
            if (d > 760) return null;
            const ex = ease(t, T - 8 + (i % 5) * 3, 16, Easing.in(Easing.cubic));
            const L2 = Math.hypot(c.x, c.y) || 1;
            const outX = (c.x / L2) * 2600 * ex, outY = (c.y / L2) * 2600 * ex;
            const fadeNear = 1 - ease(d, 520, 240, Easing.linear);
            const fadeFar = Math.min(1, (d + 4200) / 700);
            const drift = Math.sin(t / 30 + i) * 4;
            return (
              <div key={i} style={{ position: "absolute", left: 540 - c.w / 2 + c.x, top: 960 - c.w / c.ar / 2 + c.y, width: c.w, height: c.w / c.ar, transform: `translate3d(${outX}px, ${outY}px, ${d}px) rotateY(${c.ry + drift}deg) rotateZ(${c.rz + ex * (c.rz > 0 ? 25 : -25)}deg)`, opacity: fadeNear * fadeFar, borderRadius: 30, overflow: "hidden", boxShadow: "0 30px 70px rgba(26,26,26,0.28)", border: "8px solid #fff" }}>
                <Img src={staticFile(c.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            );
          })}
          {/* la photo réelle : la cible de la caméra */}
          <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateZ(${-ZP + camZ}px)`, borderRadius: photoR, overflow: "hidden", boxShadow: "0 30px 90px rgba(26,26,26,0.35)" }}>
            <Img src={staticFile(PHOTO)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        </div>
      </div>
    </div>
  );
};

// image courante : photo, puis chaque style la remplace par une ouverture circulaire depuis le tabouret
const Stage: React.FC<{ t: number }> = ({ t }) => {
  const cur = STYLES.filter((s) => t >= S(s.at) - 2);
  const layers = [{ src: PHOTO, at: -1 }, ...cur.map((s) => ({ src: s.img, at: S(s.at) }))];
  return (
    <>
      {layers.map((l, i) => {
        const q = i === 0 ? 1 : ease(t, l.at - 2, 16, Easing.inOut(Easing.cubic));
        const r = q * 1700;
        const clip = i === 0 ? undefined : `circle(${r}px at ${CX}px ${CY}px)`;
        const settle = i === 0 ? 1 : 1.07 - 0.07 * ease(t, l.at, 24, Easing.out(Easing.cubic));
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", inset: 0, clipPath: clip }}><Cover src={l.src} zoom={settle} /></div>
            {i > 0 && q > 0 && q < 1 ? <div style={{ position: "absolute", left: CX - r, top: CY - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `10px solid ${WHITE}`, boxSizing: "border-box", boxShadow: "0 0 40px rgba(0,0,0,0.25)" }} /> : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

const W = (t: number, a: number, b: number) => t >= S(a) && t < S(b);
const Fade = (t: number, a: number, b: number) => Math.min(sp(t, S(a), 14), 1 - ease(t, S(b) - 6, 6));

// pastilles de texte sur la photo (zone haute, au-dessus du tabouret)
const Caption: React.FC<{ t: number }> = ({ t }) => {
  const item = (a: number, b: number, el: React.ReactNode, top = 380) => W(t, a, b) ? <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: Math.min(1, Fade(t, a, b) * 1.6), transform: `translateY(${(1 - Fade(t, a, b)) * 30}px) scale(${0.92 + 0.08 * Fade(t, a, b)})` }}>{el}</div> : null;
  return (
    <>
      {item(0, 2.27, <Pill><div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 90, color: RED, whiteSpace: "nowrap" }}>Photo réelle ?</div></Pill>)}
      {item(2.27, 5.64, <Pill><Ar text="تحب تكون مختلف" size={100} /></Pill>)}
      {item(5.64, 6.09, null)}
      {item(6.09, 8.7, <Pill><Ar text="برشة أنماط" size={108} /></Pill>)}
      {item(8.88, 11.2, <Pill><Ar text="الأسامي التقنية" size={96} /></Pill>)}
      {W(t, 8.88, 11.2) ? <div style={{ position: "absolute", left: 0, right: 0, top: 540, display: "flex", justifyContent: "center", gap: 90 }}>{["?", "?", "?"].map((c, i) => <div key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 150, color: WHITE, opacity: sp(t, S(9.1) + i * 4), transform: `scale(${sp(t, S(9.1) + i * 4)}) rotate(${(i - 1) * 12}deg)` }}>{c}</div>)}</div> : null}
    </>
  );
};
// miniatures des 5 styles qui s'éventaillent pendant « برشة أنماط »
const Thumbs: React.FC<{ t: number }> = ({ t }) => {
  if (!W(t, 6.2, 8.7)) return null;
  const a = S(6.3);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 620, height: 420 }}>
      {STYLES.map((s, i) => {
        const q = sp(t, a + i * 4, 11);
        const ang = (i - 2) * 11;
        return <div key={s.key} style={{ position: "absolute", left: 540 - 105 + (i - 2) * 125, top: 40 + Math.abs(i - 2) * 22, width: 210, height: 374, borderRadius: 26, overflow: "hidden", border: `6px solid ${WHITE}`, boxShadow: SH, transform: `rotate(${ang * q}deg) scale(${q})` }}><Img src={staticFile(s.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>;
      })}
    </div>
  );
};
// étiquette du style en cours
const StyleLabel: React.FC<{ t: number }> = ({ t }) => {
  const i = STYLES.findIndex((s) => t >= S(s.at) && t < S(s.end));
  if (i < 0) return null;
  const s = STYLES[i];
  const k = sp(t, S(s.at) + 4, 10);
  const light = s.key === "pencil" || s.key === "3d" || s.key === "aq";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", transform: `scale(${k})`, opacity: k }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, backgroundColor: light ? RED : WHITE, borderRadius: 999, padding: "10px 52px 10px 14px", boxShadow: SH }}>
        <div style={{ width: 80, height: 80, borderRadius: 99, backgroundColor: light ? WHITE : RED, color: light ? RED : WHITE, fontFamily: FONT, fontWeight: 900, fontSize: 46, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, color: light ? WHITE : RED, whiteSpace: "nowrap" }}>{s.name}</div>
      </div>
    </div>
  );
};


// ─────── « préparation » : à partir de 11,66 s la photo réelle rentre dans le studio Creofan ───────
const WIN = { x: 90, y: 330, w: 900, h: 1090 };
const CAN = { x: 120, y: 426, w: 480, h: 852 };
const Studio: React.FC<{ t: number }> = ({ t }) => {
  const a = S(11.66);
  if (t < a) return null;
  const q = ease(t, a, 24, Easing.inOut(Easing.cubic));
  const ui = ease(t, a + 14, 14);
  const L = CAN.x * q, T = CAN.y * q, Wd = 1080 + (CAN.w - 1080) * q, Ht = 1920 + (CAN.h - 1920) * q;
  const rad = 30 * q;
  const layers = [{ src: PHOTO, at: -1 }, ...STYLES.filter((x) => t >= S(x.at) - 2).map((x) => ({ src: x.img, at: S(x.at) }))];
  const idx = STYLES.findIndex((x) => t >= S(x.at) && t < S(x.end));
  const cur = idx >= 0 ? STYLES[idx] : null;
  const names = ["vectoriel", "crayon", "3D", "aquarelle", "paper cut"];
  const typed = "Un tabouret rouge";
  const nTyped = Math.floor(interpolate(t, [S(12.3), S(13.4)], [0, typed.length], clamp));
  const styleTxt = idx >= 0 ? names[idx] : t >= S(14.0) ? "…" : "";
  const gen = idx >= 0 ? 1 : 0;
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", inset: 0, backgroundColor: BEIGE, opacity: q }}><div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(#ecd2d0 2.5px, transparent 2.5px)", backgroundSize: "54px 54px", opacity: 0.8 }} /></div>
      {/* fenêtre */}
      <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 44, backgroundColor: WHITE, boxShadow: "0 24px 70px rgba(26,26,26,0.22)", opacity: q, transform: `scale(${0.9 + 0.1 * q})` }}>
        <div style={{ height: 70, display: "flex", alignItems: "center", gap: 12, paddingLeft: 28, opacity: ui }}>
          {["#e0463b", "#e6b93a", "#58a845"].map((c) => <div key={c} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c }} />)}
          <div style={{ marginLeft: 22, fontFamily: FONT, fontWeight: 700, fontSize: 28, color: "#8a8a8a", letterSpacing: 1 }}>Creofan Studio{cur ? <span style={{ color: RED }}> · {cur.name}</span> : null}</div>
        </div>
        {/* colonne des styles */}
        <div style={{ position: "absolute", left: 540 + 20, top: 96, width: 300 + 30, display: "flex", flexDirection: "column", gap: 20 }}>
          {STYLES.map((x, i) => {
            const k = sp(t, S(12.5) + i * 7, 11);
            const on = idx === i, done = idx > i;
            return (
              <div key={x.key} style={{ height: 112, borderRadius: 30, backgroundColor: on ? RED : done ? "#ffe9e8" : WHITE, border: `4px solid ${on || done ? RED : "#e4e0e0"}`, display: "flex", alignItems: "center", gap: 16, paddingLeft: 18, transform: `translateX(${(1 - k) * 220}px) scale(${on ? 1.05 : 1})`, opacity: k * ui, boxShadow: on ? "0 12px 30px rgba(247,50,42,0.35)" : "none" }}>
                <div style={{ width: 62, height: 62, borderRadius: 99, backgroundColor: on ? WHITE : RED, color: on ? RED : WHITE, fontFamily: FONT, fontWeight: 900, fontSize: 36, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
                <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: x.name.length > 15 ? 25 : 32, lineHeight: 1.05, color: on ? WHITE : CHAR }}>{x.name}</div>
              </div>
            );
          })}
          <div style={{ marginTop: 14, height: 100, borderRadius: 50, backgroundColor: gen ? RED : CHAR, color: WHITE, fontFamily: FONT, fontWeight: 800, fontSize: 38, display: "flex", alignItems: "center", justifyContent: "center", opacity: sp(t, S(13.6), 12) * ui }}>{gen ? "Génération…" : "Générer"}</div>
        </div>
        {/* barre de prompt */}
        <div style={{ position: "absolute", left: 30, right: 30, top: 1090 - 130, height: 100, borderRadius: 50, backgroundColor: "#f6efef", display: "flex", alignItems: "center", paddingLeft: 36, fontFamily: FONT, fontWeight: 700, fontSize: 31, color: CHAR, opacity: ui, whiteSpace: "nowrap" }}>
          <span style={{ color: "#9a9494", marginRight: 14, fontWeight: 800 }}>PROMPT</span>{typed.slice(0, nTyped)}{nTyped >= typed.length && styleTxt ? <span>, style <span style={{ color: RED }}>{styleTxt}</span></span> : null}
          <span style={{ display: "inline-block", width: 6, height: 44, marginLeft: 6, backgroundColor: Math.floor(t / 8) % 2 ? "transparent" : RED }} />
        </div>
      </div>
      {/* canevas : la photo réelle se réduit dans la fenêtre, puis change de style */}
      <div style={{ position: "absolute", left: L, top: T, width: Wd, height: Ht, borderRadius: rad, overflow: "hidden", boxShadow: q > 0.9 ? "0 10px 30px rgba(26,26,26,0.25)" : "none" }}>
        {layers.map((l, i) => {
          const qq = i === 0 ? 1 : ease(t, l.at - 2, 16, Easing.inOut(Easing.cubic));
          const r = qq * 1.3 * Math.max(Wd, Ht);
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", inset: 0, clipPath: i === 0 ? undefined : `circle(${r}px at ${Wd * 0.5}px ${Ht * 0.6}px)` }}><Img src={staticFile(l.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
              {i > 0 && qq > 0 && qq < 1 ? <div style={{ position: "absolute", left: Wd * 0.5 - r, top: Ht * 0.6 - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `8px solid ${WHITE}`, boxSizing: "border-box" }} /> : null}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

// « كل style عالم مختلف » : 5 bandes côte à côte
const Collage: React.FC<{ t: number }> = ({ t }) => {
  if (!W(t, 22.47, 26.2)) return null;
  const a = S(22.47);
  const out = ease(t, S(26.2) - 8, 8);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - out }}>
      {STYLES.map((s, i) => {
        const q = ease(t, a + i * 3, 16, Easing.out(Easing.cubic));
        return <div key={s.key} style={{ position: "absolute", left: i * 216, top: 0, width: 216, height: 1920, overflow: "hidden", transform: `translateY(${(1 - q) * (i % 2 ? -1920 : 1920)}px)` }}><Img src={staticFile(s.img)} style={{ position: "absolute", left: -i * 216 + 0, top: 0, width: 1080, height: 1920, objectFit: "cover" }} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, backgroundColor: WHITE }} /></div>;
      })}
      <div style={{ position: "absolute", left: 0, right: 0, top: 420, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a + 18)})` }}><Pill><Ar text="كل style عالم مختلف" size={92} /></Pill></div>
    </div>
  );
};
// « جرّبهم في الـ Prompt الجاي »
const PromptScene: React.FC<{ t: number }> = ({ t }) => {
  if (!W(t, 26.2, 28.0)) return null;
  const a = S(26.43);
  const names = ["vectoriel", "crayon", "3D", "aquarelle", "paper cut"];
  const idx = Math.floor(Math.max(0, t - a - 12) / 9) % 5;
  const txt = "Un tabouret rouge, style ";
  const n = Math.floor(interpolate(t, [a + 2, a + 26], [0, txt.length], clamp));
  const k = Fade(t, 26.2, 28.0);
  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(26,26,26,0.55)", opacity: k }}>
      <div style={{ position: "absolute", left: 90, top: 640, width: 900, borderRadius: 50, backgroundColor: WHITE, boxShadow: SH, padding: "50px 52px", transform: `scale(${0.9 + 0.1 * k})` }}>
        <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 30, letterSpacing: 4, color: "#999", marginBottom: 16 }}>PROMPT</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 64, lineHeight: 1.15, color: CHAR }}>{txt.slice(0, n)}{n >= txt.length ? <span style={{ color: RED }}>{names[idx]}</span> : null}<span style={{ display: "inline-block", width: 7, height: 62, marginLeft: 6, backgroundColor: Math.floor(t / 8) % 2 ? "transparent" : RED, verticalAlign: "middle" }} /></div>
      </div>
    </div>
  );
};
// « شوف الفرق » : curseur de comparaison photo ↔ style
const Compare: React.FC<{ t: number }> = ({ t }) => {
  if (!W(t, 28.0, 29.7)) return null;
  const a = S(28.1);
  const x = interpolate(t, [a, a + S(1.1)], [80, 1000], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const k = Fade(t, 28.0, 29.7);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k }}>
      <Cover src={STYLES[4].img} />
      <div style={{ position: "absolute", inset: 0, clipPath: `inset(0px ${1080 - x}px 0px 0px)` }}><Cover src={PHOTO} /></div>
      <div style={{ position: "absolute", left: x - 4, top: 0, width: 8, height: 1920, backgroundColor: WHITE, boxShadow: "0 0 30px rgba(0,0,0,0.4)" }} />
      <div style={{ position: "absolute", left: x - 48, top: 940, width: 96, height: 96, borderRadius: 99, backgroundColor: WHITE, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: SH }}>
        <svg width={54} height={54} viewBox="0 0 24 24" fill="none" stroke={RED} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><path d="M8 6l-5 6 5 6M16 6l5 6-5 6" /></svg>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", transform: `scale(${sp(t, a)})` }}><Pill><Ar text="الفرق بعينيك" size={100} /></Pill></div>
    </div>
  );
};
// question finale
const Question: React.FC<{ t: number }> = ({ t }) => {
  if (t < S(29.82)) return null;
  const a = S(29.82);
  const k = sp(t, a, 12);
  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: BEIGE, opacity: Math.min(1, k * 1.5) }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(#ecd2d0 2.5px, transparent 2.5px)", backgroundSize: "54px 54px", opacity: 0.8 }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 330, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 88, lineHeight: 1.08, color: CHAR, transform: `scale(${0.85 + 0.15 * k})` }}>Quel <span style={{ color: RED }}>style</span> vous plaît le plus ?</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 700, display: "flex", justifyContent: "center", gap: 14 }}>
        {STYLES.map((s, i) => { const q = sp(t, a + 8 + i * 4, 11); const on = t > a + 30 && Math.floor((t - a - 30) / 10) % 5 === i; return (
          <div key={s.key} style={{ width: 188, transform: `scale(${q * (on ? 1.08 : 1)}) translateY(${on ? -14 : 0}px)` }}>
            <div style={{ width: 188, height: 334, borderRadius: 26, overflow: "hidden", border: `6px solid ${on ? RED : WHITE}`, boxShadow: SH }}><Img src={staticFile(s.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>
            <div style={{ marginTop: 14, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 52, color: on ? RED : CHAR }}>{i + 1}</div>
          </div>); })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1210, display: "flex", justifyContent: "center", opacity: ease(t, a + 22, 8) }}><Pill bg={RED}><Ar text="أي style عجبك أكثر؟" size={90} color={WHITE} /></Pill></div>
    </div>
  );
};

export const StylesV1: React.FC = () => {
  const t = useCurrentFrame();
  const inOutro = t >= OUT;
  const galOn = t < S(G_END);
  const stageOn = t >= S(G_END) && t < S(11.66);
  const studioOn = t >= S(11.66) && t < S(22.47);
  return (
    <AbsoluteFill style={{ backgroundColor: RED, overflow: "hidden" }}>
      {!inOutro ? (<>
        {galOn ? <Gallery t={t} /> : null}
        {stageOn ? <Stage t={t} /> : null}
        {galOn || stageOn ? <><Thumbs t={t} /><Caption t={t} /></> : null}
        {studioOn ? <Studio t={t} /> : null}
        <Collage t={t} />
        <PromptScene t={t} />
        <Compare t={t} />
        <Question t={t} />
        <Logo />
      </>) : (
        <AbsoluteFill style={{ backgroundColor: RED }}><OutroIcon f={t - OUT} fg={WHITE} bg="transparent" size={460} cy={860} /></AbsoluteFill>
      )}
      <Audio src={staticFile(VOICE)} />
      <Audio src={staticFile("anim/music.mp3")} volume={(f) => interpolate(f, [0, 20, STYLES1_TOTAL - 45, STYLES1_TOTAL], [0, 0.15, 0.15, 0], clamp)} />
      {STYLES.map((s) => <Sequence key={s.key} from={S(s.at) - 4} durationInFrames={18}><Audio src={staticFile("habouba/sfx-whoosh.wav")} volume={0.35} /></Sequence>)}
      {[6.3, 9.1, 11.7, 22.47, 26.43, 28.1, 29.82].map((x) => <Sequence key={x} from={S(x)} durationInFrames={14}><Audio src={staticFile("cc/pop.wav")} volume={0.25} /></Sequence>)}
      <Sequence from={0} durationInFrames={20}><Audio src={staticFile("habouba/sfx-boom.wav")} volume={0.3} /></Sequence>
    </AbsoluteFill>
  );
};
void PINK; void WHITE; void StyleLabel;

// Couverture Reel (9:16) — 5 styles côte à côte, texte dans la zone centrale
export const CoverStyles: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: BEIGE, overflow: "hidden" }}>
    {STYLES.map((s, i) => (
      <div key={s.key} style={{ position: "absolute", left: i * 216, top: 0, width: 216, height: 1920, overflow: "hidden", borderRight: i < 4 ? `6px solid ${WHITE}` : "none" }}>
        <Img src={staticFile(s.img)} style={{ position: "absolute", left: -i * 216, top: 0, width: 1080, height: 1920, objectFit: "cover" }} />
      </div>
    ))}
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(26,26,26,0.35) 0%, rgba(26,26,26,0) 30%, rgba(26,26,26,0) 70%, rgba(26,26,26,0.35) 100%)" }} />
    <Logo />
    <div style={{ position: "absolute", left: 0, right: 0, top: 780, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
      <div style={{ backgroundColor: RED, borderRadius: 70, padding: "6px 60px 22px", transform: "rotate(-2.5deg)", boxShadow: SH }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 22, fontFamily: FONT, fontWeight: 900, color: WHITE, whiteSpace: "nowrap" }}><span style={{ fontSize: 190, lineHeight: 1 }}>5</span><span style={{ fontSize: 84 }}>styles d'images</span></div>
      </div>
      <Pill rot={1.5}><Ar text="نفس الصورة، عالم مختلف" size={76} /></Pill>
    </div>
  </AbsoluteFill>
);
