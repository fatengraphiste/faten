import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Sequence, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { FontLoader } from "./fonts";
import { Outro } from "./Outro";

export const FPS = 30;
const NAVY = "#19226d", RED = "#db4041";
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const elastic = (x: number, amp = 1, per = 0.5) => { if (x <= 0) return 0; if (x >= 1) return 1; const a = Math.max(1, amp); const s = (per / (2 * Math.PI)) * Math.asin(1 / a); return 1 - a * Math.pow(2, -10 * x) * Math.sin(((x + s) * 2 * Math.PI) / per); };
const prog = (t: number, t0: number, d: number) => cl((t - t0) / d);
const mixc = (a: string, b: string, k: number) => { const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join(""); };

// ───────── chronologie : voix1 (signature) puis nouvelle voix (de benzart à tataouine…) ─────────
const V2_OFF = 4.506;                    // voix1 (4.206 s) + 0.3 s
const VD = 10.109375;                    // durée de la nouvelle voix
export const END = V2_OFF + VD + 0.4;
export const MAP_FRAMES = Math.round(END * FPS) + 150;
const V = (x: number) => V2_OFF + x;     // temps dans la nouvelle voix
export const T = {
  bizerte: V(0.95), tataouine: V(1.45), route: [V(1.05), V(1.95)] as [number, number],
  sweep: [V(2.55), V(4.40)] as [number, number],
  rural: V(4.95), city: V(5.65), wherever: V(6.2), endC: V(6.95),
  dim: V(7.05), line1: V(7.16), time: V(8.38), quality: V(9.16),
};
const L1 = 1.38, L2 = 2.5, SH0 = V2_OFF - 0.65, SH1 = V2_OFF + 0.55;

// pins de la carte : [index DOM, x, y, largeur, hauteur]
const PINS: [number, number, number, number, number][] = [[327, 586, 351, 44, 62], [328, 727, 328, 44, 62], [329, 652, 478, 37, 52], [330, 694, 724, 37, 52], [331, 771, 732, 37, 52], [332, 575, 866, 37, 52], [333, 722, 913, 37, 52], [334, 691, 1051, 37, 52], [335, 586, 1209, 37, 52], [336, 471, 1045, 37, 52], [337, 300, 935, 37, 52], [338, 410, 847, 37, 52], [339, 422, 703, 37, 52], [340, 326, 573, 37, 52], [341, 580, 724, 37, 52], [342, 584, 579, 37, 52], [343, 516, 456, 37, 52], [344, 502, 346, 37, 52], [345, 425, 405, 37, 52], [346, 711, 591, 37, 52], [347, 449, 561, 37, 52], [348, 567, 266, 37, 52], [349, 408, 311, 37, 52], [350, 343, 446, 37, 52]];
const BIZ = 348, TAT = 335;
const tipOf = (p: (typeof PINS)[number]): [number, number] => [p[1] + p[3] / 2, p[2] + p[4] - 1];
const SWEEP = PINS.filter((p) => p[0] !== BIZ && p[0] !== TAT).sort((a, b) => a[2] - b[2]);
const pinTime = (idx: number) => { if (idx === BIZ) return T.bizerte; if (idx === TAT) return T.tataouine; const k = SWEEP.findIndex((p) => p[0] === idx); return T.sweep[0] + (k / (SWEEP.length - 1)) * (T.sweep[1] - T.sweep[0]); };
// route de la voix : de Bizerte (nord) à Tataouine (sud)
const R0 = tipOf(PINS.find((p) => p[0] === BIZ)!), R1: [number, number] = [tipOf(PINS.find((p) => p[0] === TAT)!)[0], PINS.find((p) => p[0] === TAT)![2] - 6];

const WHEELS: [number, number, number][] = [[97, 784.5, 1421.5], [121, 630.5, 1421.5], [172, 409.5, 1421.5], [196, 357.5, 1421.5], [220, 305.5, 1421.5]];
const SPEED = 250;
const DASH_A = 1.856e-4, DASH_X0 = 68.2, DASH_DX = 43.3;

const Inner: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const host = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null); const [h] = useState(() => delayRender("camion map svg"));
  useEffect(() => { fetch(staticFile("camion-map.svg")).then((r) => r.text()).then(setSvg); }, []);
  useEffect(() => { if (svg) requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h))); }, [svg, h]);

  useLayoutEffect(() => {
    const s = host.current?.querySelector("svg") as SVGSVGElement | null; if (!s) return;
    try {
      const q = (i: number) => s.querySelector(`[data-i="${i}"]`) as SVGElement | null;
      // tirets de route procéduraux (suivent la courbure de la route)
      if (!s.querySelector("#dashes")) {
        const d25 = q(25); if (d25) d25.style.display = "none";
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("id", "dashes");
        for (let k = 0; k < 28; k++) { const r = document.createElementNS("http://www.w3.org/2000/svg", "rect"); r.setAttribute("x", "-10.5"); r.setAttribute("y", "-3.2"); r.setAttribute("width", "21"); r.setAttribute("height", "6.4"); r.setAttribute("rx", "3"); r.setAttribute("fill", "#cccccc"); g.appendChild(r); }
        d25?.parentElement?.insertBefore(g, d25.nextSibling);
      }
      const dg = s.querySelector("#dashes") as SVGElement; const off = (SPEED * t) % DASH_DX;
      Array.from(dg.children).forEach((r, k) => { let x = DASH_X0 + DASH_DX * (k - 2) - off; const y = 1471.1 + DASH_A * (x - 585) * (x - 585); const ang = (Math.atan(2 * DASH_A * (x - 585)) * 180) / Math.PI; r.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(2)})`); });
      // décor de la planète : glisse doucement
      const dec = q(293); if (dec) dec.setAttribute("transform", `rotate(${((-SPEED * t) / 3000) * 180 / Math.PI * 0.6} 540 4400)`);
      // camion : rebond + roues
      const bob = 1.6 * Math.sin(t * 9) + 0.8 * Math.sin(t * 21); const tr = q(28); if (tr) tr.setAttribute("transform", `translate(0 ${bob.toFixed(2)})`);
      const wa = ((SPEED * t) / 22.5) * 180 / Math.PI;
      for (const [i, cx, cy] of WHEELS) { const e = q(i); if (e) e.setAttribute("transform", `rotate(${wa.toFixed(2)} ${cx} ${cy})`); }
      // nuages / soleil
      [[308, -34, 0.55], [311, 30, 0.45], [354, -26, 0.7], [355, 36, 0.5], [356, 28, 0.6]].forEach(([i, A, w], k) => { const e = q(i); if (e) e.setAttribute("transform", `translate(${(A * Math.sin(t * w + k * 1.7)).toFixed(2)} ${(7 * Math.sin(t * 0.9 + k * 2.3)).toFixed(2)})`); });
      { const hs = 1 + 0.07 * Math.sin(t * 1.6); const e = q(309); if (e) e.setAttribute("transform", `translate(100.5 208.5) scale(${hs.toFixed(3)}) translate(-100.5 -208.5)`); const e2 = q(310); if (e2) e2.setAttribute("transform", `translate(100.5 208.5) scale(${(1 + 0.025 * Math.sin(t * 1.6 + 1)).toFixed(3)}) translate(-100.5 -208.5)`); }
      // pins de la carte
      const dim = 1 - 0.82 * eo(prog(t, T.dim, 0.4));
      for (const p of PINS) {
        const e = q(p[0]); if (!e) continue; const tip = tipOf(p); const tp = pinTime(p[0]); const lt = t - tp;
        if (lt < 0) { e.style.opacity = "0"; continue; }
        const big = p[0] === BIZ || p[0] === TAT; const base = big ? 1.4 : 1;
        const sc = elastic(prog(lt, 0, 0.5), 1.5, 0.5) * base * (1 + (lt > 0 ? 0 : 0));
        const dy = -70 * (1 - eo(prog(lt, 0, 0.3)));
        // vague de pulsation pendant « ريف / مدينة / وين ما تكون »
        const wv = (tw: number) => 0.16 * Math.exp(-Math.pow((t - tw) * 7, 2));
        const yk = (p[2] - 266) / (1261 - 266);
        const pulse = 1 + wv(T.rural + yk * 1.6) + wv(T.wherever + (1 - yk) * 0.7);
        e.setAttribute("transform", `translate(${tip[0]} ${tip[1] + dy}) scale(${(sc * pulse).toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`);
        e.style.opacity = String(cl(lt * 10) * (big ? 1 : dim * 1 + (1 - dim) * 0.0) * (big ? 1 : 1) + (big ? 0 : 0));
        if (big) e.style.opacity = String(cl(lt * 10) * (0.35 + 0.65 * dim));
      }
      // pins du sol de la planète : suivent le décor
      for (const i of [324, 325, 326, 351, 352, 353]) { const e = q(i); if (e) e.setAttribute("transform", `rotate(${((-SPEED * t) / 3000) * 180 / Math.PI * 0.6} 540 4400)`); }
    } catch (e) { console.log("FXERR", String(e)); }
  });

  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} dangerouslySetInnerHTML={svg ? { __html: svg } : undefined} />
      <Overlay t={t} />
      <Sequence from={Math.round(END * FPS)} durationInFrames={150}><OutroW /></Sequence>
    </AbsoluteFill>
  );
};
export const CamionMap: React.FC = () => <FontLoader><Inner /></FontLoader>;

const FONTF = "GEPF, Cairo, sans-serif";
const Latin: React.FC<{ children: string }> = ({ children }) => <span dir="ltr" style={{ unicodeBidi: "isolate", display: "inline-block" }}>{children}</span>;
const Banner: React.FC<{ t: number }> = ({ t }) => {
  // slogan : grand sur la voix1, puis réduit et déplacé en bas (sur la planète)
  if (t < L1 - 0.05 || t > END - 0.2) return null;
  const m = eio(prog(t, SH0, SH1 - SH0)); const y = 680 + (1500 - 680) * m; const sc = 1 - 0.42 * m;
  const fade = 1 - prog(t, END - 0.35, 0.2);
  const lines = [["سلعة متاعك توصل", L1, RED], ["لوين إنت موجود !", L2, NAVY]] as const;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: 84, lineHeight: 1.22, transform: `scale(${sc})`, transformOrigin: "50% 0%", opacity: fade }}>
      {lines.map(([l, t0, c], i) => <div key={i} style={{ color: mixc(c, "#ffffff", m), transform: `scale(${elastic(prog(t, t0, 0.55), 1.25, 0.5)})`, opacity: prog(t, t0, 0.12) }}>{l}</div>)}
    </div>
  );
};
const Pill: React.FC<{ x: number; y: number; text: string; t: number; t0: number; t1: number; size?: number; w?: number }> = ({ x, y, text, t, t0, t1, size = 40, w = 220 }) => {
  if (t < t0 || t > t1) return null; const a = elastic(prog(t, t0, 0.45), 1.4, 0.5) * (1 - prog(t, t1 - 0.2, 0.2));
  return <div style={{ position: "absolute", left: x - w / 2, top: y - size, width: w, height: size * 1.9, borderRadius: size, background: "#fff", border: `4px solid ${NAVY}`, boxShadow: "0 6px 16px rgba(25,34,109,0.18)", display: "flex", alignItems: "center", justifyContent: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: size, color: NAVY, transform: `scale(${a})`, opacity: cl(a * 2) }}>{text}</div>;
};
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  // route Bizerte → Tataouine
  const rp = eo(prog(t, T.route[0], T.route[1] - T.route[0])); const rfade = 1 - prog(t, T.sweep[1] + 0.2, 0.5) * 0.7 - prog(t, T.dim, 0.3) * 0.3;
  const midx = (R0[0] + R1[0]) / 2 + 60;
  const pathD = `M${R0[0]} ${R0[1] + 4} Q${midx} ${(R0[1] + R1[1]) / 2} ${R1[0]} ${R1[1]}`;
  // textes de fin
  const showD = t >= T.line1 - 0.05 && t < END - 0.1;
  const tl = (t0: number, text: string, y: number, size: number, color: string) => { const a = elastic(prog(t, t0, 0.5), 1.3, 0.5); return <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: size, color, transform: `scale(${a})`, opacity: cl(a * 2) }}>{text}</div>; };
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {rp > 0 && <path d={pathD} fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" strokeDasharray="1 14" pathLength={1} style={{ strokeDasharray: `${rp} 2`, opacity: 0.0 }} />}
        {rp > 0 && <path d={pathD} fill="none" stroke={RED} strokeWidth={7} strokeLinecap="round" strokeDasharray="14 14" opacity={0.85 * rfade} style={{ clipPath: `inset(0 0 ${(1 - rp) * 100}% 0)` }} />}
      </svg>
      <Banner t={t} />
      <Pill x={R0[0] + 190} y={296} text="بنزرت" t={t} t0={T.bizerte + 0.15} t1={T.sweep[1] + 0.2} w={200} />
      <Pill x={R1[0] - 190} y={1262 - 8} text="تطاوين" t={t} t0={T.tataouine + 0.15} t1={T.sweep[1] + 0.2} w={200} />
      <Pill x={170} y={770} text="ريف" t={t} t0={T.rural} t1={T.endC} w={170} />
      <Pill x={910} y={620} text="مدينة" t={t} t0={T.city} t1={T.endC} w={190} />
      {showD && <div style={{ opacity: 1 - prog(t, END - 0.35, 0.25) }}>
        {tl(T.line1, "سلعة متاعك تصلك", 620, 78, NAVY)}
        {t < T.quality - 0.02 && t >= T.time && <>{tl(T.time, "في وقتها", 740, 116, RED)}</>}
        {t >= T.quality - 0.02 && tl(T.quality, "و مضمونة", 740, 116, NAVY)}
        {t >= T.time && t < T.quality - 0.02 && <Clock t={t - T.time} />}
        {t >= T.quality - 0.02 && <Shield t={t - T.quality} />}
      </div>}
    </>
  );
};
const Clock: React.FC<{ t: number }> = ({ t }) => { const p = elastic(prog(t, 0, 0.5), 1.3, 0.5); return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><g transform={`translate(540 520) scale(${p * 0.85})`}><circle r={64} fill="#fff" stroke={NAVY} strokeWidth={10} /><path d={`M0 -36 V0 L${28 * Math.cos(t * 8)} ${28 * Math.sin(t * 8)}`} stroke={RED} strokeWidth={10} strokeLinecap="round" fill="none" /><circle r={8} fill={NAVY} /></g></svg>; };
const Shield: React.FC<{ t: number }> = ({ t }) => { const p = elastic(prog(t, 0, 0.5), 1.3, 0.5); const tick = prog(t, 0.25, 0.4); return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><g transform={`translate(540 520) scale(${p * 0.85})`}><path d="M0 -70 L58 -48 V6 Q58 52 0 78 Q-58 52 -58 6 V-48 Z" fill={NAVY} /><path d="M-26 4 L-8 24 L28 -20" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} /></g></svg>; };
const OutroW: React.FC = () => { const f = useCurrentFrame(); return <div style={{ position: "absolute", inset: 0, background: "#fff" }}><div style={{ position: "absolute", inset: 0, opacity: Math.min(1, f / 10) }}><Outro t={f / FPS} /></div></div>; };
void Latin;
