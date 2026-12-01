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
  zag: V(0.2), bizerte: V(0.95), tataouine: V(1.45),
  sweep: [V(2.55), V(4.40)] as [number, number],
  rural: V(4.95), city: V(5.65), wherever: V(6.2), endC: V(6.95),
  dim: V(7.05), line1: V(7.16), time: V(8.38), quality: V(9.16),
};
// hook : fenêtre « pip » du camion sur fond bleu, puis la scène SVG entre en plein écran
const L1 = 1.38, L2 = 2.5, EXP0 = 3.2, EXP1 = 3.95;
const PIP = { x: 120, y: 650, w: 840, h: 640, r: 60 };

// pins de la carte : [index DOM, x, y, largeur, hauteur]
const PINS: [number, number, number, number, number][] = [[327, 586, 351, 44, 62], [328, 727, 328, 44, 62], [329, 652, 478, 37, 52], [330, 694, 724, 37, 52], [331, 771, 732, 37, 52], [332, 575, 866, 37, 52], [333, 722, 913, 37, 52], [334, 691, 1051, 37, 52], [335, 586, 1209, 37, 52], [336, 471, 1045, 37, 52], [337, 300, 935, 37, 52], [338, 410, 847, 37, 52], [339, 422, 703, 37, 52], [340, 326, 573, 37, 52], [341, 580, 724, 37, 52], [342, 584, 579, 37, 52], [343, 516, 456, 37, 52], [344, 502, 346, 37, 52], [345, 425, 405, 37, 52], [346, 711, 591, 37, 52], [347, 449, 561, 37, 52], [348, 567, 266, 37, 52], [349, 408, 311, 37, 52], [350, 343, 446, 37, 52]];
const BIZ = 348, TAT = 335;
const tipOf = (p: (typeof PINS)[number]): [number, number] => [p[1] + p[3] / 2, p[2] + p[4] - 1];
const SWEEP = PINS.filter((p) => p[0] !== BIZ && p[0] !== TAT).sort((a, b) => a[2] - b[2]);   // les autres pins
const pinTime = (idx: number) => { if (idx === BIZ) return T.bizerte; if (idx === TAT) return T.tataouine; const k = SWEEP.findIndex((p) => p[0] === idx); return T.sweep[0] + (k / (SWEEP.length - 1)) * (T.sweep[1] - T.sweep[0]); };
// usine de Zaghouan : emplacement réel du gouvernorat sur la carte (nord-est du centre, au sud de Tunis, à l'ouest du golfe de Hammamet, entre Siliana et Nabeul)
const ORG: [number, number] = [605, 466];
// trajets en arc depuis l'usine de Zaghouan vers chaque pin (arrivée = pop du pin)
const routeOf = (idx: number) => { const p = PINS.find((q) => q[0] === idx)!; const tp = tipOf(p); const dx = tp[0] - ORG[0], dy = tp[1] - ORG[1]; const dist = Math.hypot(dx, dy); const sg = idx % 2 ? 1 : -1; const cx = (ORG[0] + tp[0]) / 2 - (dy / dist) * dist * 0.18 * sg, cy = (ORG[1] + tp[1]) / 2 + (dx / dist) * dist * 0.18 * sg; return { tp, cx, cy, t1: pinTime(idx), t0: pinTime(idx) - (idx === BIZ || idx === TAT ? 0.42 : 0.4) }; };
const bez = (a: [number, number], c: [number, number], b: [number, number], u: number): [number, number] => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];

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
      // pins de la carte
      const dim = 1 - 0.82 * eo(prog(t, T.dim, 0.4));
      for (const p of PINS) {
        const e = q(p[0]); if (!e) continue;
        const tip = tipOf(p); const tp = pinTime(p[0]); const lt = t - tp;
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
      // entrée de scène SVG (après le hook pip) : carte, logo, soleil, nuages
      const mapE = q(17); if (mapE) { const a = eo(prog(t, EXP0 + 0.2, 0.8)); mapE.style.opacity = String(a); mapE.setAttribute("transform", `translate(530 947) scale(${(0.86 + 0.14 * a).toFixed(3)}) translate(-530 -947)`); }
      const logo = q(312); if (logo) { const a = prog(t, EXP1 - 0.1, 0.5); const dyL = -90 * (1 - elastic(a, 1.3, 0.5)); logo.style.opacity = String(cl(a * 3)); logo.setAttribute("transform", `translate(0 ${dyL.toFixed(1)})`); }
      { const a = elastic(prog(t, EXP0 + 0.1, 0.7), 1.4, 0.55); for (const i of [309, 310]) { const e = q(i); if (e) e.setAttribute("transform", `translate(100.5 208.5) scale(${(a * (1 + 0.05 * Math.sin(t * 1.6))).toFixed(3)}) translate(-100.5 -208.5)`); } }
      const slide = (1 - eo(prog(t, EXP0, 0.9)));
      [[308, -34, 0.55, 500], [311, 30, 0.45, -500], [354, -26, 0.7, 500], [355, 36, 0.5, -500], [356, 28, 0.6, -500]].forEach(([i, A, w, dx], k) => { const e = q(i); if (e) e.setAttribute("transform", `translate(${(A * Math.sin(t * w + k * 1.7) + dx * slide).toFixed(2)} ${(7 * Math.sin(t * 0.9 + k * 2.3)).toFixed(2)})`); });
      // pins du sol de la planète : suivent le décor
      for (const i of [324, 325, 326, 351, 352, 353]) { const e = q(i); if (e) e.setAttribute("transform", `rotate(${((-SPEED * t) / 3000) * 180 / Math.PI * 0.6} 540 4400)`); }
    } catch (e) { console.log("FXERR", String(e)); }
  });

  // fenêtre pip : le « live » de la scène (camion qui roule) dans un cadre arrondi sur fond bleu, puis elle s'agrandit en plein écran
  const pop = elastic(prog(t, 0.05, 0.6), 1.25, 0.5); const m = eio(prog(t, EXP0, EXP1 - EXP0));
  const pw = PIP.w * Math.max(0.001, pop), ph = PIP.h * Math.max(0.001, pop);
  const x0 = (540 - pw / 2) * (1 - m), y0 = (960 - ph / 2) * (1 - m), x1 = (540 + pw / 2) + (1080 - (540 + pw / 2)) * m, y1 = (960 + ph / 2) + (1920 - (960 + ph / 2)) * m, rr = PIP.r * (1 - m);
  const tx = (540 - 561) * (1 - m), ty = (960 - 1300) * (1 - m);
  const clip = `inset(${(y0 - ty).toFixed(1)}px ${(1080 - x1 + tx).toFixed(1)}px ${(1920 - y1 + ty).toFixed(1)}px ${(x0 - tx).toFixed(1)}px round ${rr.toFixed(1)}px)`;
  const inHook = t < EXP1;
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <div ref={host} style={{ position: "absolute", inset: 0, clipPath: clip, WebkitClipPath: clip, transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)` }} dangerouslySetInnerHTML={svg ? { __html: svg } : undefined} />
      {inHook && <div style={{ position: "absolute", left: x0, top: y0, width: x1 - x0, height: y1 - y0, borderRadius: rr, border: "10px solid #fff", boxSizing: "border-box", boxShadow: "0 30px 70px rgba(0,0,0,0.45)", opacity: 1 - m, pointerEvents: "none" }} />}
      {t < EXP1 && <HookText t={t} m={m} />}
      <Overlay t={t} />
      <Sequence from={Math.round(END * FPS)} durationInFrames={150}><OutroW /></Sequence>
    </AbsoluteFill>
  );
};
export const CamionMap: React.FC = () => <FontLoader><Inner /></FontLoader>;

const FONTF = "GEPF, Cairo, sans-serif";
const HookText: React.FC<{ t: number; m: number }> = ({ t, m }) => {
  const f = 1 - prog(t, EXP0 - 0.1, 0.3);
  const a1 = elastic(prog(t, L1, 0.55), 1.25, 0.5), a2 = elastic(prog(t, L2, 0.55), 1.25, 0.5);
  void m;
  return (
    <div style={{ opacity: f }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 440, textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: 92, color: "#fff", transform: `scale(${a1})`, opacity: prog(t, L1, 0.12) }}>سلعة متاعك توصل</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1320, textAlign: "center", direction: "rtl", transform: `scale(${a2})`, opacity: prog(t, L2, 0.12) }}>
        <span style={{ display: "inline-block", background: RED, color: "#fff", borderRadius: 40, padding: "6px 44px", fontFamily: FONTF, fontWeight: 800, fontSize: 88 }}>لوين إنت موجود !</span>
      </div>
    </div>
  );
};
const Banner: React.FC<{ t: number }> = ({ t }) => {
  // slogan réduit, en bas sur la planète (après l'entrée de scène)
  const t0 = EXP1 - 0.05; if (t < t0 || t > END - 0.2) return null;
  const a = elastic(prog(t, t0, 0.55), 1.25, 0.5); const fade = 1 - prog(t, END - 0.35, 0.2);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1500, textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: 49, lineHeight: 1.22, color: "#fff", transform: `scale(${a})`, transformOrigin: "50% 0%", opacity: fade * cl(a * 3) }}>
      <div>سلعة متاعك توصل</div><div>لوين إنت موجود !</div>
    </div>
  );
};
const Pill: React.FC<{ x: number; y: number; text: string; t: number; t0: number; t1: number; size?: number; w?: number }> = ({ x, y, text, t, t0, t1, size = 40, w = 220 }) => {
  if (t < t0 || t > t1) return null; const a = elastic(prog(t, t0, 0.45), 1.4, 0.5) * (1 - prog(t, t1 - 0.2, 0.2));
  return <div style={{ position: "absolute", left: x - w / 2, top: y - size, width: w, height: size * 1.9, borderRadius: size, background: "#fff", border: `4px solid ${NAVY}`, boxShadow: "0 6px 16px rgba(25,34,109,0.18)", display: "flex", alignItems: "center", justifyContent: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: size, color: NAVY, transform: `scale(${a})`, opacity: cl(a * 2) }}>{text}</div>;
};
// mots clés mis en valeur : grand, coloré, avec icône et soulignement rouge
const Tree: React.FC = () => <g fill={NAVY}><circle cx={0} cy={-18} r={30} /><circle cx={-22} cy={0} r={22} /><circle cx={22} cy={0} r={22} /><rect x={-6} y={4} width={12} height={34} rx={3} /></g>;
const City: React.FC = () => <g fill={NAVY}><rect x={-44} y={-6} width={26} height={44} /><rect x={-12} y={-40} width={30} height={78} /><rect x={24} y={-20} width={24} height={58} /><g fill="#fff"><rect x={-5} y={-30} width={8} height={9} /><rect x={7} y={-30} width={8} height={9} /><rect x={-5} y={-12} width={8} height={9} /><rect x={7} y={-12} width={8} height={9} /><rect x={-5} y={6} width={8} height={9} /><rect x={7} y={6} width={8} height={9} /></g></g>;
const Key: React.FC<{ t: number; t0: number; t1: number; text: string; color: string; icon: "tree" | "city" | "none"; size?: number; y?: number }> = ({ t, t0, t1, text, color, icon, size = 210, y = 600 }) => {
  if (t < t0 || t > t1) return null;
  const a = elastic(prog(t, t0, 0.5), 1.5, 0.5); const out = 1 - prog(t, t1 - 0.2, 0.2); const u = eo(prog(t, t0 + 0.1, 0.4));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, opacity: cl(a * 2) * out, transform: `scale(${a})`, transformOrigin: "50% 60%" }}>
      {icon !== "none" && <svg width={1080} height={130} style={{ position: "absolute", left: 0, top: -140 }}><g transform="translate(540 70) scale(1.6)">{icon === "tree" ? <Tree /> : <City />}</g></svg>}
      <div style={{ textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: size, lineHeight: 1.1, color, textShadow: "0 0 18px #fff, 0 0 36px #fff, 0 4px 0 rgba(255,255,255,0.9)" }}>{text}</div>
      <div style={{ margin: "6px auto 0", height: 14, width: 420 * u, borderRadius: 7, background: RED }} />
    </div>
  );
};
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const dests = [BIZ, TAT, ...SWEEP.map((p) => p[0])];
  const dimK = 1 - 0.85 * prog(t, T.dim, 0.4);
  const showD = t >= T.line1 - 0.05 && t < END - 0.1;
  const tl = (t0: number, text: string, y: number, size: number, color: string) => { const a = elastic(prog(t, t0, 0.5), 1.3, 0.5); return <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: size, color, transform: `scale(${a})`, opacity: cl(a * 2) }}>{text}</div>; };
  const zp = elastic(prog(t, T.zag, 0.55), 1.4, 0.5); const zr = ((t - T.zag) % 1.4) / 1.4;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* trajets : de l'usine de Zaghouan vers chaque pin */}
        {t >= T.zag && dests.map((idx) => { const r = routeOf(idx); if (t < r.t0) return null; const u = eo(prog(t, r.t0, r.t1 - r.t0)); const n = 18; const pts = Array.from({ length: n + 1 }, (_, k) => bez(ORG, [r.cx, r.cy], r.tp, (k / n) * u)); const done = t > r.t1;
          const d = "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L"); const head = bez(ORG, [r.cx, r.cy], r.tp, u);
          return <g key={idx} opacity={(done ? 0.42 : 0.9) * dimK}><path d={d} fill="none" stroke={NAVY} strokeWidth={4.5} strokeLinecap="round" strokeDasharray="12 10" strokeDashoffset={-t * 60} />{!done && <circle cx={head[0]} cy={head[1]} r={9} fill="#fff" stroke={RED} strokeWidth={5} />}</g>; })}
        {/* usine de fabrication (Zaghouan) : icône bleue */}
        {t >= T.zag && <g transform={`translate(${ORG[0]} ${ORG[1]}) scale(${zp})`}>
          <circle r={36 + 46 * zr} fill="none" stroke={NAVY} strokeWidth={4} opacity={0.5 * (1 - zr)} />
          <circle r={48} fill="#fff" stroke={NAVY} strokeWidth={6} />
          <g fill={NAVY} transform="scale(1.05)"><path d="M-24 20 V-8 L-10 -1 V-9 L5 -1 V-9 L24 -1 V20 Z" /><path d="M13 -3 V-28 H22 V-3 Z" /><g fill="#fff"><rect x={-17} y={5} width={8} height={8} /><rect x={-4} y={5} width={8} height={8} /><rect x={9} y={5} width={8} height={8} /></g></g>
        </g>}
      </svg>
      <Banner t={t} />
      <Pill x={ORG[0]} y={ORG[1] + 100} text="مصنع زغوان" t={t} t0={T.zag + 0.2} t1={T.sweep[1] + 0.2} w={250} size={36} />
      <Key t={t} t0={T.rural} t1={T.city - 0.02} text="ريف" color={NAVY} icon="tree" />
      <Key t={t} t0={T.city} t1={T.wherever - 0.02} text="مدينة" color={RED} icon="city" />
      <Key t={t} t0={T.wherever} t1={T.endC} text="وين ما تكون" color={NAVY} icon="none" size={120} y={640} />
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
