import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FontLoader } from "./fonts";
import { Outro } from "./Outro";
import { LOGO_PATHS } from "./logo";

const FPS = 30;
const NAVY = "#19226d", RED = "#db4041", F = "GEPF, Cairo, sans-serif";
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const ei = (x: number) => x * x * x;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const elastic = (x: number, amp = 1, per = 0.5) => { if (x <= 0) return 0; if (x >= 1) return 1; const a = Math.max(1, amp); const s = (per / (2 * Math.PI)) * Math.asin(1 / a); return 1 - a * Math.pow(2, -10 * x) * Math.sin(((x + s) * 2 * Math.PI) / per); };
const prog = (t: number, t0: number, d: number) => cl((t - t0) / d);

// ───────── rythme : 143,6 BPM → 1 temps = 0.4178 s ; 1 plan = 5 s = 12 temps = 3 mesures ; coupes sur les temps ─────────
export const BEAT = 60 / 143.6;                    // tempo mesuré de la musique
export const PLAN = 12 * BEAT;                     // ≈ 5 s : 12 temps = 3 mesures
export const HOOK = 8 * BEAT;                       // 2 mesures : montée de la musique (flashs rapides) avant le drop
const W = 1080, H = 1920, G = 0;                  // cellules jointives, sans espacement
type Rect = { x: number; y: number; w: number; h: number };
const FULL: Rect = { x: 0, y: 0, w: W, h: H };
// « plein cadre » d'un média héros : bande centrale 1080×1060 (zone safe) + deux bandes de médias en haut et en bas (plus de fond flouté)
const HERO: Rect = { x: 0, y: 430, w: W, h: 1060 };
const STRIP_T: Rect = { x: 0, y: 0, w: W, h: 430 }, STRIP_B: Rect = { x: 0, y: 1490, w: W, h: 430 };
type Dir = "l" | "r" | "u" | "d";
type Media = { k: "v" | "p"; src: string; a: number; speed?: number; ox?: number; oy?: number };
const V = (src: string, speed = 1.5, ox = 0.5, oy = 0.5): Media => ({ k: "v", src, a: 848 / 478, speed, ox, oy });
const P = (src: string, ox = 0.5, oy = 0.5, a = 4 / 3): Media => ({ k: "p", src, a, ox, oy });
type Txt = { big?: string; small?: string; sub?: string; red?: boolean };
type Layout = "g22" | "r3" | "t12" | "g23" | "r4";
type Plan = { layout: Layout; m: Media[]; hero: number; strips: [Media, Media]; txt?: Txt };

// cellule 0 = média héros du plan précédent (liaison : il rétrécit dans la grille suivante)
const MV = { m1: V("m1", 1.8), m3: V("m3", 1.8), m4: V("m4", 1.8), m5: V("m5", 1.8), m7: V("m7", 1.8), m9: V("m9", 1.8), g2: V("g2", 1.8), g1: V("g1", 1.4) };
export const PLANS: Plan[] = [
  { layout: "g22", m: [P("p_20"), MV.m1, P("p_15_2"), V("m2", 1.5)], hero: 1, strips: [P("p_17_2"), P("p_16")], txt: { big: "DALLE MIXTE", sub: "alvéolée + poutrelles-entrevous" } },
  { layout: "r3", m: [MV.m1, V("b1", 1, 0.45), MV.m3], hero: 2, strips: [V("u1", 1.5), P("p_14_1")], txt: { big: "ACCOMPAGNEMENT", small: "LOGISTIQUE", red: true } },
  { layout: "t12", m: [MV.m3, MV.m4, P("p_17_4", 0.5, 0.5, 4 / 3)], hero: 1, strips: [P("p_20"), V("m8", 1.5)], txt: { big: "إشراف ميداني" } },
  { layout: "g23", m: [MV.m4, P("p_19_3", 0.5, 0.55, 3 / 4), MV.m5, P("p_18_3"), V("m6", 1.5), P("p_16")], hero: 2, strips: [V("g3", 1.5), P("p_18_5")] },
  { layout: "r4", m: [MV.m5, V("u1", 1.5), P("p_14"), MV.m7], hero: 3, strips: [P("p_14"), V("m6", 1.5)] },
  { layout: "g22", m: [MV.m7, MV.g2, P("p_11"), V("m8", 1.5)], hero: 1, strips: [P("p_11"), V("m2", 1.5)] },
  { layout: "t12", m: [MV.g2, V("g3", 1.5), MV.m9], hero: 2, strips: [P("p_12_2"), V("m8", 1.5)] },
  { layout: "g23", m: [MV.m9, P("p_14_1"), P("p_17_1"), V("g3", 1.3, 0.5, 0.5), P("p_12_2"), MV.g1], hero: 5, strips: [P("p_17_1"), P("p_14")], txt: { small: "SURFACE", big: "266 m²", red: true } },
];
export const END_T = HOOK + PLANS.length * PLAN;
export const REEL2_FRAMES = Math.round(END_T * FPS) + 150;

const grid = (cols: number, rowsN: number, rowH?: number[]): Rect[] => {
  const out: Rect[] = []; const cw = (W - G * (cols - 1)) / cols;
  const hs = rowH ?? Array.from({ length: rowsN }, () => (H - G * (rowsN - 1)) / rowsN); let y = 0;
  for (let r = 0; r < rowsN; r++) { for (let c = 0; c < cols; c++) out.push({ x: c * (cw + G), y, w: cw, h: hs[r] }); y += hs[r] + G; }
  return out;
};
const LAYOUT: Record<Layout, Rect[]> = {
  g22: grid(2, 2), r3: grid(1, 3), r4: grid(1, 4), g23: grid(2, 3),
  t12: [{ x: 0, y: 0, w: W, h: 1100 }, { x: 0, y: 1108, w: (W - G) / 2, h: H - 1108 }, { x: (W - G) / 2 + G, y: 1108, w: (W - G) / 2, h: H - 1108 }],
};
const exitDir = (layout: Layout, i: number, rs: Rect[]): Dir => {
  if (layout === "t12") return i === 0 ? "u" : "d";
  const r = rs[i]; const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (layout === "r3" || layout === "r4") return i % 2 ? "r" : "l";
  return i % 3 === 0 ? (cx < W / 2 ? "l" : "r") : cx < W / 2 ? "l" : "r";   // gauche pour les cellules de gauche, droite pour celles de droite
};
const away = (r: Rect, d: Dir): Rect => d === "l" ? { ...r, x: -r.w - 20 } : d === "r" ? { ...r, x: W + 20 } : d === "u" ? { ...r, y: -r.h - 20 } : { ...r, y: H + 20 };

type KF = { t: number; r: Rect; e: "o" | "i" | "io" };
type Layer = { id: string; m: Media; t0: number; t1: number; kf: KF[]; z: number; hero: boolean };
const buildLayers = (): Layer[] => {
  const layers: Layer[] = []; let prevHero: Layer | null = null;
  PLANS.forEach((pl, k) => {
    const T = HOOK + k * PLAN; const rs = LAYOUT[pl.layout]; const newHero: { l: Layer | null } = { l: null }; const lastPlan = k === PLANS.length - 1;
    pl.m.forEach((m, i) => {
      const dir = exitDir(pl.layout, i, rs); const rect = rs[i];
      const isHero = i === pl.hero; const lastPlan = k === PLANS.length - 1;
      if (i === 0 && k > 0 && prevHero) {            // liaison : le héros précédent (plein cadre) rétrécit dans la cellule 0
        prevHero.kf.push({ t: T + BEAT, r: rect, e: "io" });
        prevHero.kf.push({ t: T + 4 * BEAT, r: rect, e: "io" });
        prevHero.kf.push({ t: T + 5 * BEAT, r: away(rect, dir), e: "i" });
        prevHero.t1 = T + 5 * BEAT; return;
      }
      const tin = T + i * BEAT * 0.5; const from = away(rect, dir);
      const kf: KF[] = [{ t: tin, r: from, e: "o" }, { t: tin + BEAT, r: rect, e: "o" }];
      let t1: number;
      if (isHero) {
        kf.push({ t: T + 4 * BEAT, r: rect, e: "io" }, { t: T + 6 * BEAT, r: HERO, e: "io" }, { t: T + PLAN, r: HERO, e: "io" });
        t1 = T + PLAN;
      } else {
        kf.push({ t: T + 4 * BEAT, r: rect, e: "io" }, { t: T + 5 * BEAT, r: away(rect, dir), e: "i" });
        t1 = T + 5 * BEAT;
      }
      const L: Layer = { id: `${k}_${i}`, m, t0: tin, t1, kf, z: isHero ? 5 : 1, hero: isHero };
      layers.push(L); if (isHero) newHero.l = L;
    });
    // bandes de médias au-dessus et au-dessous du héros agrandi (trajets vers le haut et le bas)
    [STRIP_T, STRIP_B].forEach((sr, si) => {
      const d: Dir = si === 0 ? "u" : "d"; const ts = T + 4 * BEAT; const te = lastPlan ? END_T + 1.2 : T + PLAN + 0.8 * BEAT;
      const kfs: KF[] = [{ t: ts, r: away(sr, d), e: "o" }, { t: ts + 2 * BEAT, r: sr, e: "o" }, { t: te - (lastPlan ? 0.01 : 0.8 * BEAT), r: sr, e: "io" }];
      if (!lastPlan) kfs.push({ t: te, r: away(sr, d), e: "i" });
      layers.push({ id: `${k}_s${si}`, m: pl.strips[si], t0: ts, t1: te, kf: kfs, z: 2, hero: false });
    });
    prevHero = newHero.l;
    if (lastPlan && prevHero) { prevHero.kf[prevHero.kf.length - 1].t = END_T + 1.2; prevHero.t1 = END_T + 1.2; }
  });
  // les héros restent actifs jusqu'à la fin de leur liaison ; z plus haut pendant l'expansion
  layers.forEach((l) => { if (l.hero) l.z = 5; });
  return layers;
};
const LAYERS = buildLayers();

const rectAt = (l: Layer, t: number): Rect | null => {
  const kf = l.kf; if (t < kf[0].t || t > kf[kf.length - 1].t + 0.001) return null;
  let i = 0; while (i < kf.length - 2 && t > kf[i + 1].t) i++;
  const a = kf[i], b = kf[i + 1]; const u0 = prog(t, a.t, Math.max(1e-6, b.t - a.t)); const u = b.e === "o" ? eo(u0) : b.e === "i" ? ei(u0) : eio(u0);
  return { x: lerp(a.r.x, b.r.x, u), y: lerp(a.r.y, b.r.y, u), w: lerp(a.r.w, b.r.w, u), h: lerp(a.r.h, b.r.h, u) };
};

const MediaView: React.FC<{ l: Layer; r: Rect; t: number }> = ({ l, r, t }) => {
  const m = l.m; const asp = m.a;
  const mw = Math.max(r.w, r.h * asp) * (1 + 0.06 * prog(t, l.t0, l.t1 - l.t0)); const mh = mw / asp;   // cover : le média remplit la cellule, sans déformation
  const left = (r.w - mw) * (m.ox ?? 0.5), top = (r.h - mh) * (m.oy ?? 0.5);
  const st: React.CSSProperties = { position: "absolute", left, top, width: mw, height: mh };
  return m.k === "v" ? <OffthreadVideo src={staticFile(`fou/${m.src}.mp4`)} muted playbackRate={m.speed ?? 1} style={st} /> : <Img src={staticFile(`fou/${m.src}.jpg`)} style={st} />;
};
const LayerView: React.FC<{ l: Layer }> = ({ l }) => {
  const t = useCurrentFrame() / FPS; const r = rectAt(l, t); if (!r) return null;
  return <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, overflow: "hidden", background: "#0d1240", zIndex: l.z, boxShadow: l.hero && r.w > 1000 ? "none" : "0 0 0 0 transparent" }}><MediaView l={l} r={r} t={t} /></div>;
};

const Pin: React.FC = () => <svg width={44} height={56} viewBox="0 0 44 56" style={{ margin: "0 12px" }}><path d="M22 2C11 2 3 10 3 21c0 14 19 33 19 33s19-19 19-33C41 10 33 2 22 2z" fill={RED} /><circle cx={22} cy={21} r={8} fill="#fff" /></svg>;
const Place: React.FC<{ t: number }> = ({ t }) => {
  const a = elastic(prog(t, 0.2, 0.55), 1.3, 0.5);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 305, display: "flex", justifyContent: "center", opacity: cl(a * 2), transform: `scale(${a})`, zIndex: 50 }}>
      <div style={{ display: "flex", alignItems: "center", background: "#fff", borderRadius: 70, padding: "14px 44px", boxShadow: "0 10px 30px rgba(25,34,109,0.35)", fontFamily: F, fontWeight: 800, fontSize: 52, color: NAVY }}>
        <span>Mosquée à</span><Pin /><span style={{ color: RED }}>Fouchana</span>
      </div>
    </div>
  );
};
const Text: React.FC<{ tx: Txt; lt: number }> = ({ tx, lt }) => {
  const t0 = 6 * BEAT; const a = elastic(prog(lt, t0, 0.5), 1.35, 0.5); const out = 1 - prog(lt, PLAN - 0.2, 0.2);
  if (lt < t0) return null;
  const isAr = !!tx.big && /[؀-ۿ]/.test(tx.big);
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 860, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: cl(a * 2) * out, transform: `scale(${a})`, zIndex: 40 }}>
      {tx.small && <div style={{ background: "#fff", color: NAVY, borderRadius: 40, padding: "6px 34px", fontFamily: F, fontWeight: 700, fontSize: 40, letterSpacing: 6, boxShadow: "0 8px 22px rgba(0,0,0,0.3)" }}>{tx.small}</div>}
      {tx.big && <div style={{ background: tx.red ? RED : NAVY, color: "#fff", borderRadius: 60, padding: isAr ? "0 60px" : "6px 50px", fontFamily: F, fontWeight: 800, fontSize: isAr ? 130 : 86, lineHeight: 1.25, direction: isAr ? "rtl" : "ltr", textAlign: "center", boxShadow: "0 14px 34px rgba(0,0,0,0.35)" }}>{tx.big}</div>}
      {tx.sub && <div style={{ background: "#fff", color: NAVY, borderRadius: 40, padding: "8px 36px", fontFamily: F, fontWeight: 700, fontSize: 42, boxShadow: "0 8px 22px rgba(0,0,0,0.3)" }}>{tx.sub}</div>}
    </div>
  );
};
const PlanText: React.FC = () => {
  const t = useCurrentFrame() / FPS; if (t < HOOK) return null; const k = Math.min(PLANS.length - 1, Math.floor((t - HOOK) / PLAN)); const tx = PLANS[k].txt;
  return tx && t < END_T ? <Text tx={tx} lt={t - HOOK - k * PLAN} /> : null;
};
// hook (montée de la musique) : 4 flashs plein cadre, un toutes les 2 temps, avec « coup de zoom » sur chaque temps
const HOOK_MEDIA: Media[] = [P("p_19_3", 0.5, 0.55, 3 / 4), P("p_20", 0.62, 0.5), P("p_18_4", 0.5, 0.5), P("p_14", 0.5, 0.5)];
const Hook: React.FC = () => {
  const t = useCurrentFrame() / FPS; if (t >= HOOK + 0.05) return null;
  const k = Math.min(3, Math.floor(t / (2 * BEAT))); const lt = t - k * 2 * BEAT; const m = HOOK_MEDIA[k];
  const z = 1.18 - 0.18 * eo(prog(lt, 0, 0.3)); const flash = 1 - prog(lt, 0, 0.12);
  const mw = Math.max(W, H * m.a); const mh = mw / m.a;                // cover plein cadre 9:16, sans déformation
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#0d1240", zIndex: 30 }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${z})` }}><Img src={staticFile(`fou/${m.src}.jpg`)} style={{ position: "absolute", left: (W - mw) * (m.ox ?? 0.5), top: (H - mh) * (m.oy ?? 0.5), width: mw, height: mh }} /></div>
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash * 0.7 }} />
      {t > 2 * BEAT && <Text tx={{ small: "NOTRE INTERVENTION", big: "مساهمتنا" }} lt={6 * BEAT + (t - 2 * BEAT) * 0.6} />}
    </div>
  );
};
const OutroW: React.FC = () => { const f = useCurrentFrame(); return <div style={{ position: "absolute", inset: 0, background: "#fff", zIndex: 100 }}><div style={{ position: "absolute", inset: 0, opacity: Math.min(1, f / 8) }}><Outro t={f / FPS} /></div></div>; };

export const FouchanaReel2: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <FontLoader>
      <AbsoluteFill style={{ background: NAVY }}>
        {LAYERS.map((l) => {
          const from = Math.floor(l.t0 * FPS), dur = Math.ceil((l.t1 - l.t0) * FPS) + 2;
          // chaque média démarre à son entrée ; vitesse accélérée (1.3× à 1.8×)
          return <Sequence key={l.id} from={from} durationInFrames={dur} layout="none"><LayerSeq l={l} /></Sequence>;
        })}
        {t < END_T && <Place t={t} />}
        {t < END_T && <div style={{ position: "absolute", left: 340, top: 1545, width: 400, height: 96, borderRadius: 48, background: "#fff", boxShadow: "0 10px 30px rgba(25,34,109,0.35)", zIndex: 50 }} />}
        {t < END_T && <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, zIndex: 51 }}><g transform="translate(540 1593) scale(0.24) translate(-485 -125)">{LOGO_PATHS.map((p, i) => (p.rect ? <rect key={i} x={p.rect[0]} y={p.rect[1]} width={p.rect[2]} height={p.rect[3]} fill={NAVY} /> : <path key={i} d={p.d} fill={p.c === "r" ? RED : NAVY} />))}</g></svg>}
        <Hook />
        <PlanText />
        <Sequence from={Math.round(END_T * FPS)} durationInFrames={150}><OutroW /></Sequence>
      </AbsoluteFill>
    </FontLoader>
  );
};
// dans une Sequence, le temps local repart à 0 : on repasse en temps global pour les mouvements
const LayerSeq: React.FC<{ l: Layer }> = ({ l }) => {
  const lf = useCurrentFrame(); const t = l.t0 + lf / FPS; const r = rectAt(l, t); if (!r) return null;
  return <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, overflow: "hidden", background: "#0d1240", zIndex: l.z }}><MediaView l={l} r={r} t={t} /></div>;
};
void LayerView;
