import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FontLoader } from "./fonts";
import { Outro } from "./Outro";
import { LOGO_PATHS } from "./logo";

const FPS = 30;
const NAVY = "#19226d", RED = "#db4041", F = "GEPF, Cairo, sans-serif";
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const elastic = (x: number, amp = 1, per = 0.5) => { if (x <= 0) return 0; if (x >= 1) return 1; const a = Math.max(1, amp); const s = (per / (2 * Math.PI)) * Math.asin(1 / a); return 1 - a * Math.pow(2, -10 * x) * Math.sin(((x + s) * 2 * Math.PI) / per); };
const prog = (t: number, t0: number, d: number) => cl((t - t0) / d);

// ───────── montage : 120 BPM, une scène = 2 s (4 temps), coupes sur les temps forts ─────────
export const SCENE = 2.0;
type Media = { k: "v" | "p"; src: string; ox?: number; oy?: number; z?: number };
type Txt = { big?: string; small?: string; sub?: string; red?: boolean; t0: number };
type Scene = { layout: "r4" | "r3" | "t12" | "g22" | "g23" | "one"; m: Media[]; txt?: Txt };
const V = (src: string, ox = 0.5, oy = 0.5, z = 1): Media => ({ k: "v", src, ox, oy, z });
const P = (src: string, ox = 0.5, oy = 0.5, z = 1): Media => ({ k: "p", src, ox, oy, z });
export const SCENES: Scene[] = [
  { layout: "r4", m: [P("p_20", 0.5, 0.5), P("p_19_3", 0.5, 0.55), P("p_18_4", 0.5, 0.6), P("p_17_2", 0.5, 0.5)], txt: { small: "NOTRE INTERVENTION", big: "مساهمتنا", t0: 0.35 } },
  { layout: "r3", m: [V("b1", 0.5, 0.5), P("p_15_2", 0.5, 0.5), P("p_16", 0.5, 0.5)] },
  { layout: "r3", m: [V("a1", 0.5, 0.5), P("p_18_2", 0.5, 0.45), V("a2", 0.5, 0.5)], txt: { big: "DALLE MIXTE", sub: "alvéolée + poutrelles-entrevous", t0: 0.3 } },
  { layout: "g22", m: [V("e1", 0.5, 0.5), V("e3", 0.5, 0.5), P("p_18_5", 0.5, 0.5), P("p_17_4", 0.5, 0.5)] },
  { layout: "t12", m: [V("a3", 0.5, 0.55), V("e2", 0.5, 0.5), P("p_18_3", 0.5, 0.5)], txt: { big: "ACCOMPAGNEMENT", small: "LOGISTIQUE", red: true, t0: 0.3 } },
  { layout: "r3", m: [V("a4", 0.5, 0.5), P("p_17_1", 0.5, 0.5), V("a5", 0.5, 0.5)] },
  { layout: "r4", m: [P("p_14", 0.5, 0.5), P("p_14_1", 0.5, 0.5), P("p_12_2", 0.5, 0.55), P("p_17_2", 0.5, 0.5)], txt: { big: "إشراف ميداني", t0: 0.3 } },
  { layout: "g22", m: [V("c1", 0.5, 0.5, 1.1), V("c2", 0.5, 0.5, 1.1), P("p_14", 0.5, 0.5), P("p_14_1", 0.5, 0.5)] },
  { layout: "t12", m: [P("p_11", 0.5, 0.5), V("a5", 0.5, 0.5), P("p_12_2", 0.5, 0.5)], txt: { small: "SURFACE", big: "266 m²", red: true, t0: 0.3 } },
  { layout: "g23", m: [V("a2"), V("e4", 0.5, 0.5), V("a3"), P("p_20"), P("p_18_4"), P("p_11")] },
  { layout: "one", m: [V("c1", 0.5, 0.5, 1.2)], txt: { big: "DEMANDEZ VOTRE DEVIS", sub: "+216 29 611 748", t0: 0.3 } },
];
export const END_T = SCENES.length * SCENE;
export const REEL_FRAMES = Math.round(END_T * FPS) + 150;

// ───────── géométrie des panneaux : zone utile 4:5 (x 60–1020, y 400–1620) ─────────
const BX = 0, BY = 0, BW = 1080, BH = 1920, G = 8;          // panneaux en plein cadre ; textes et logo restent dans la zone safe 4:5
const CX = 60, CY = 400, CW = 960, CH = 1140;                  // carte de la scène finale
type R = { x: number; y: number; w: number; h: number; dir: "l" | "r" | "t" | "b" };
const rows = (n: number): R[] => Array.from({ length: n }, (_, i) => { const h = (BH - G * (n - 1)) / n; return { x: BX, y: BY + i * (h + G), w: BW, h, dir: i % 2 ? "r" : "l" } as R; });
const LAYOUT: Record<Scene["layout"], R[]> = {
  r3: rows(3), r4: rows(4),
  t12: (() => { const th = 1000, bh = BH - th - G, bw = (BW - G) / 2; return [{ x: BX, y: BY, w: BW, h: th, dir: "t" }, { x: BX, y: BY + th + G, w: bw, h: bh, dir: "l" }, { x: BX + bw + G, y: BY + th + G, w: bw, h: bh, dir: "r" }] as R[]; })(),
  g22: (() => { const w = (BW - G) / 2, h = (BH - G) / 2; return [0, 1, 2, 3].map((i) => ({ x: BX + (i % 2) * (w + G), y: BY + Math.floor(i / 2) * (h + G), w, h, dir: (["l", "r", "l", "r"] as const)[i] })) as R[]; })(),
  g23: (() => { const w = (BW - G) / 2, h = (BH - 2 * G) / 3; return [0, 1, 2, 3, 4, 5].map((i) => ({ x: BX + (i % 2) * (w + G), y: BY + Math.floor(i / 2) * (h + G), w, h, dir: (["l", "r", "r", "l", "l", "r"] as const)[i] })) as R[]; })(),
  one: [{ x: CX, y: CY, w: CW, h: CH, dir: "b" }],
};

const Panel: React.FC<{ r: R; m: Media; i: number; lt: number }> = ({ r, m, i, lt }) => {
  const e = eo(prog(lt, i * 0.06, 0.32));                      // entrée décalée, glissée depuis le côté
  const off = (1 - e) * (r.dir === "l" ? -160 : r.dir === "r" ? 160 : 0), offY = (1 - e) * (r.dir === "t" ? -140 : r.dir === "b" ? 140 : 0);
  const zoom = (m.z ?? 1) * (1 + 0.07 * (lt / SCENE));
  const fit: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${(m.ox ?? 0.5) * 100}% ${(m.oy ?? 0.5) * 100}%`, transform: `scale(${zoom})`, transformOrigin: `${(m.ox ?? 0.5) * 100}% ${(m.oy ?? 0.5) * 100}%` };
  return (
    <div style={{ position: "absolute", left: r.x + off, top: r.y + offY, width: r.w, height: r.h, overflow: "hidden", opacity: e, background: "#0d1240", borderRadius: 6 }}>
      {m.k === "v" ? <OffthreadVideo src={staticFile(`fou/${m.src}.mp4`)} muted style={fit} /> : <Img src={staticFile(`fou/${m.src}.jpg`)} style={fit} />}
    </div>
  );
};

const Pin: React.FC = () => <svg width={44} height={56} viewBox="0 0 44 56" style={{ margin: "0 12px" }}><path d="M22 2C11 2 3 10 3 21c0 14 19 33 19 33s19-19 19-33C41 10 33 2 22 2z" fill={RED} /><circle cx={22} cy={21} r={8} fill="#fff" /></svg>;
const Place: React.FC<{ t: number }> = ({ t }) => {
  const a = elastic(prog(t, 0.15, 0.55), 1.3, 0.5);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 305, display: "flex", justifyContent: "center", opacity: cl(a * 2), transform: `scale(${a})` }}>
      <div style={{ display: "flex", alignItems: "center", background: "#fff", borderRadius: 70, padding: "14px 44px", boxShadow: "0 10px 30px rgba(25,34,109,0.25)", fontFamily: F, fontWeight: 800, fontSize: 52, color: NAVY }}>
        <span>Mosquée à</span><Pin /><span style={{ color: RED }}>Fouchana</span>
      </div>
    </div>
  );
};
const Text: React.FC<{ tx: Txt; lt: number }> = ({ tx, lt }) => {
  const a = elastic(prog(lt, tx.t0, 0.5), 1.35, 0.5); const out = 1 - prog(lt, SCENE - 0.15, 0.15);
  const bg = tx.red ? RED : NAVY;
  const isAr = !!tx.big && /[؀-ۿ]/.test(tx.big);
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 880, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: cl(a * 2) * out, transform: `scale(${a})` }}>
      {tx.small && <div style={{ background: "#fff", color: NAVY, borderRadius: 40, padding: "6px 34px", fontFamily: F, fontWeight: 700, fontSize: 40, letterSpacing: 6, boxShadow: "0 8px 22px rgba(0,0,0,0.25)" }}>{tx.small}</div>}
      {tx.big && <div style={{ background: bg, color: "#fff", borderRadius: 60, padding: isAr ? "0 60px" : "6px 50px", fontFamily: F, fontWeight: 800, fontSize: isAr ? 130 : 86, lineHeight: 1.25, direction: isAr ? "rtl" : "ltr", textAlign: "center", boxShadow: "0 14px 34px rgba(0,0,0,0.3)" }}>{tx.big}</div>}
      {tx.sub && <div style={{ background: "#fff", color: NAVY, borderRadius: 40, padding: "8px 36px", fontFamily: F, fontWeight: 700, fontSize: 42, boxShadow: "0 8px 22px rgba(0,0,0,0.25)" }}>{tx.sub}</div>}
    </div>
  );
};
const SceneView: React.FC<{ s: Scene }> = ({ s }) => {
  const f = useCurrentFrame(); const lt = f / FPS; const rs = LAYOUT[s.layout];
  return (
    <AbsoluteFill>
      {s.layout === "one" && <div style={{ position: "absolute", inset: 0, background: NAVY }} />}
      {s.m.map((m, i) => <Panel key={i} r={rs[i]} m={m} i={i} lt={lt} />)}
      {s.layout === "one" && <div style={{ position: "absolute", left: CX, top: CY, width: CW, height: CH, background: "linear-gradient(to bottom, rgba(25,34,109,0.35), rgba(25,34,109,0.65))", borderRadius: 6 }} />}
      {s.txt && <Text tx={s.txt} lt={lt} />}
    </AbsoluteFill>
  );
};
const OutroW: React.FC = () => { const f = useCurrentFrame(); return <div style={{ position: "absolute", inset: 0, background: "#fff" }}><div style={{ position: "absolute", inset: 0, opacity: Math.min(1, f / 10) }}><Outro t={f / FPS} /></div></div>; };

export const FouchanaReel: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  return (
    <FontLoader>
      <AbsoluteFill style={{ background: "#ffffff" }}>
        {SCENES.map((s, i) => (
          <Sequence key={i} from={Math.round(i * SCENE * FPS)} durationInFrames={Math.round(SCENE * FPS)}><SceneView s={s} /></Sequence>
        ))}
        {t < END_T && <Place t={t} />}
        {t < END_T && <div style={{ position: "absolute", left: 340, top: 1545, width: 400, height: 96, borderRadius: 48, background: "#fff", boxShadow: "0 10px 30px rgba(25,34,109,0.3)" }} />}
        {t < END_T && <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><g transform="translate(540 1593) scale(0.24) translate(-485 -125)">{LOGO_PATHS.map((p, i) => (p.rect ? <rect key={i} x={p.rect[0]} y={p.rect[1]} width={p.rect[2]} height={p.rect[3]} fill={NAVY} /> : <path key={i} d={p.d} fill={p.c === "r" ? RED : NAVY} />))}</g></svg>}
        <Sequence from={Math.round(END_T * FPS)} durationInFrames={150}><OutroW /></Sequence>
      </AbsoluteFill>
    </FontLoader>
  );
};
