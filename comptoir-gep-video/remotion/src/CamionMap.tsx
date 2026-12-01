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

// ───────── chronologie : klaxon (1 s) → voix1 (signature) → nouvelle voix (de benzart à tataouine…) ─────────
export const HORN = 1.65;                 // « piiiip » du camion (1,55 s) avant la voix
const V2_OFF = HORN + 4.506;              // voix1 (4.206 s) + 0.3 s
const VD = 10.109375;                     // durée de la nouvelle voix
export const END = V2_OFF + VD + 0.4;
export const MAP_FRAMES = Math.round(END * FPS) + 150;
const V = (x: number) => V2_OFF + x;      // temps dans la nouvelle voix
const L1 = HORN + 1.38, L2 = HORN + 2.5, EXP0 = HORN + 3.0, EXP1 = HORN + 3.85;
export const T = {
  zag: V(0.2), pins: [V(0.9), V(4.4)] as [number, number], routesOff: V(4.55),
  rural: V(4.95), city: V(5.65), wherever: V(6.2), endC: V(6.95),
  dim: V(7.05), line1: V(7.16), time: V(8.38), quality: V(9.16),
};

// pins de la carte : [index DOM, x, y, largeur, hauteur]
const PINS: [number, number, number, number, number][] = [[327, 586, 351, 44, 62], [328, 727, 328, 44, 62], [329, 652, 478, 37, 52], [330, 694, 724, 37, 52], [331, 771, 732, 37, 52], [332, 575, 866, 37, 52], [333, 722, 913, 37, 52], [334, 691, 1051, 37, 52], [335, 586, 1209, 37, 52], [336, 471, 1045, 37, 52], [337, 300, 935, 37, 52], [338, 410, 847, 37, 52], [339, 422, 703, 37, 52], [340, 326, 573, 37, 52], [341, 580, 724, 37, 52], [342, 584, 579, 37, 52], [343, 516, 456, 37, 52], [344, 502, 346, 37, 52], [345, 425, 405, 37, 52], [346, 711, 591, 37, 52], [347, 449, 561, 37, 52], [348, 567, 266, 37, 52], [349, 408, 311, 37, 52], [350, 343, 446, 37, 52]];
const tipOf = (p: (typeof PINS)[number]): [number, number] => [p[1] + p[3] / 2, p[2] + p[4] - 1];
const ORDER = [...PINS].sort((a, b) => a[2] - b[2]);                       // du nord (Bizerte) au sud (Tataouine)
const pinTime = (idx: number) => T.pins[0] + (ORDER.findIndex((p) => p[0] === idx) / (ORDER.length - 1)) * (T.pins[1] - T.pins[0]);
// usine de Zaghouan : emplacement réel du gouvernorat sur la carte (nord-est du centre, au sud de Tunis, à l'ouest du golfe de Hammamet, entre Siliana et Nabeul)
const ORG: [number, number] = [605, 466];
const bez = (a: [number, number], c: [number, number], b: [number, number], u: number): [number, number] => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
const ROUTES = PINS.map((p) => { const tp = tipOf(p); const dx = tp[0] - ORG[0], dy = tp[1] - ORG[1]; const dist = Math.hypot(dx, dy) || 1; const sg = p[0] % 2 ? 1 : -1; return { idx: p[0], tp, c: [(ORG[0] + tp[0]) / 2 - (dy / dist) * dist * 0.18 * sg, (ORG[1] + tp[1]) / 2 + (dx / dist) * dist * 0.18 * sg] as [number, number], t1: pinTime(p[0]), t0: pinTime(p[0]) - 0.4 }; });

const WHEELS: [number, number, number][] = [[97, 784.5, 1421.5], [121, 630.5, 1421.5], [172, 409.5, 1421.5], [196, 357.5, 1421.5], [220, 305.5, 1421.5]];
const SPEED = 250;
const DASH_A = 1.856e-4, DASH_X0 = 68.2, DASH_DX = 43.3;
const SVGNS = "http://www.w3.org/2000/svg";

const Inner: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const host = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string | null>(null); const [h] = useState(() => delayRender("camion map svg"));
  useEffect(() => { fetch(staticFile("camion-map.svg")).then((r) => r.text()).then(setSvg); }, []);
  useEffect(() => { if (svg) requestAnimationFrame(() => requestAnimationFrame(() => continueRender(h))); }, [svg, h]);

  useLayoutEffect(() => {
    const s = host.current?.querySelector("svg") as SVGSVGElement | null; if (!s) return;
    try {
      const q = (i: number) => s.querySelector(`[data-i="${i}"]`) as SVGElement | null;
      // tirets de route procéduraux + calque des trajets (sous les pins)
      if (!s.querySelector("#dashes")) {
        const d25 = q(25); if (d25) d25.style.display = "none";
        const g = document.createElementNS(SVGNS, "g"); g.setAttribute("id", "dashes");
        for (let k = 0; k < 28; k++) { const r = document.createElementNS(SVGNS, "rect"); r.setAttribute("x", "-10.5"); r.setAttribute("y", "-3.2"); r.setAttribute("width", "21"); r.setAttribute("height", "6.4"); r.setAttribute("rx", "3"); r.setAttribute("fill", "#cccccc"); g.appendChild(r); }
        d25?.parentElement?.insertBefore(g, d25.nextSibling);
        const rg = document.createElementNS(SVGNS, "g"); rg.setAttribute("id", "routes");
        for (let k = 0; k < PINS.length; k++) { const p = document.createElementNS(SVGNS, "path"); p.setAttribute("fill", "none"); p.setAttribute("stroke", NAVY); p.setAttribute("stroke-width", "4.5"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-dasharray", "12 10"); rg.appendChild(p); const c = document.createElementNS(SVGNS, "circle"); c.setAttribute("r", "9"); c.setAttribute("fill", "#fff"); c.setAttribute("stroke", RED); c.setAttribute("stroke-width", "5"); rg.appendChild(c); }
        const firstPin = q(324); firstPin?.parentElement?.insertBefore(rg, firstPin);
      }
      const dg = s.querySelector("#dashes") as SVGElement; const off = (SPEED * t) % DASH_DX;
      Array.from(dg.children).forEach((r, k) => { const x = DASH_X0 + DASH_DX * (k - 2) - off; const y = 1471.1 + DASH_A * (x - 585) * (x - 585); const ang = (Math.atan(2 * DASH_A * (x - 585)) * 180) / Math.PI; r.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(2)})`); });

      // ── entrée de scène (après le hook klaxon) : planète qui monte, camion qui arrive, carte, logo, soleil, nuages ──
      const e1 = prog(t, EXP0 + 0.15, 0.9);                       // planète
      const pdy = 620 * (1 - elastic(e1, 1.15, 0.7));
      const rot = ((-SPEED * t) / 3000) * 180 / Math.PI * 0.6;
      const pl = q(20); if (pl) pl.setAttribute("transform", `translate(0 ${pdy.toFixed(1)})`);
      const dec = q(293); if (dec) dec.setAttribute("transform", `translate(0 ${pdy.toFixed(1)}) rotate(${rot} 540 4400)`);
      for (const i of [324, 325, 326, 351, 352, 353]) { const e = q(i); if (e) e.setAttribute("transform", `translate(0 ${pdy.toFixed(1)}) rotate(${rot} 540 4400)`); }
      const ent = eo(prog(t, EXP0 + 0.35, 1.0)); const tx0 = -1000 * (1 - ent);   // camion : arrive de la gauche
      const bob = (1.6 * Math.sin(t * 9) + 0.8 * Math.sin(t * 21)) * (0.4 + 0.6 * ent) + pdy;
      const tr = q(28); if (tr) tr.setAttribute("transform", `translate(${tx0.toFixed(1)} ${bob.toFixed(2)})`);
      const wa = ((SPEED * t) / 22.5) * 180 / Math.PI + (1000 * ent) / 22.5 * 180 / Math.PI;
      for (const [i, cx, cy] of WHEELS) { const e = q(i); if (e) e.setAttribute("transform", `rotate(${wa.toFixed(2)} ${cx} ${cy})`); }
      const mapE = q(17); if (mapE) { const a = eo(prog(t, EXP0 + 0.5, 0.8)); mapE.style.opacity = String(a); mapE.setAttribute("transform", `translate(530 947) scale(${(0.86 + 0.14 * a).toFixed(3)}) translate(-530 -947)`); }
      const logo = q(312); if (logo) { const a = prog(t, EXP1 - 0.05, 0.5); logo.style.opacity = String(cl(a * 3)); logo.setAttribute("transform", `translate(0 ${(-90 * (1 - elastic(a, 1.3, 0.5))).toFixed(1)})`); }
      { const a = elastic(prog(t, EXP0 + 0.3, 0.7), 1.4, 0.55); for (const i of [309, 310]) { const e = q(i); if (e) e.setAttribute("transform", `translate(100.5 208.5) scale(${(a * (1 + 0.05 * Math.sin(t * 1.6))).toFixed(3)}) translate(-100.5 -208.5)`); } }
      const slide = 1 - eo(prog(t, EXP0 + 0.1, 1.0));
      [[308, -34, 0.55, 500], [311, 30, 0.45, -500], [354, -26, 0.7, 500], [355, 36, 0.5, -500], [356, 28, 0.6, -500]].forEach(([i, A, w, dx], k) => { const e = q(i); if (e) e.setAttribute("transform", `translate(${(A * Math.sin(t * w + k * 1.7) + dx * slide).toFixed(2)} ${(7 * Math.sin(t * 0.9 + k * 2.3)).toFixed(2)})`); });

      // ── trajets de l'usine vers chaque pin (sous les pins) ──
      const rg = s.querySelector("#routes") as SVGElement; const offR = 1 - eo(prog(t, T.routesOff, 0.35));
      ROUTES.forEach((r, k) => {
        const pth = rg.children[2 * k] as SVGElement, hd = rg.children[2 * k + 1] as SVGElement;
        if (t < r.t0 || t < T.zag || offR <= 0) { pth.setAttribute("opacity", "0"); hd.setAttribute("opacity", "0"); return; }
        const u = eo(prog(t, r.t0, r.t1 - r.t0)); const done = t > r.t1;
        const pts = Array.from({ length: 19 }, (_, j) => bez(ORG, r.c, r.tp, (j / 18) * u));
        pth.setAttribute("d", "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L")); pth.setAttribute("stroke-dashoffset", String((-t * 60).toFixed(1)));
        pth.setAttribute("opacity", String(((done ? 0.42 : 0.9) * offR).toFixed(3)));
        const head = bez(ORG, r.c, r.tp, u); hd.setAttribute("cx", head[0].toFixed(1)); hd.setAttribute("cy", head[1].toFixed(1)); hd.setAttribute("opacity", done ? "0" : String(offR.toFixed(3)));
      });

      // ── pins de la carte (au premier plan) ──
      const dim = (1 - 0.65 * eo(prog(t, T.rural - 0.15, 0.3))) * (1 - eo(prog(t, T.dim, 0.4)));   // pins atténués pendant les mots-clés, puis retirés
      for (const p of PINS) {
        const e = q(p[0]); if (!e) continue; const tip = tipOf(p); const tp = pinTime(p[0]); const lt = t - tp;
        if (lt < 0) { e.style.opacity = "0"; continue; }
        const sc = elastic(prog(lt, 0, 0.5), 1.5, 0.5); const dy = -70 * (1 - eo(prog(lt, 0, 0.3)));
        const wv = (tw: number) => 0.16 * Math.exp(-Math.pow((t - tw) * 7, 2)); const yk = (p[2] - 266) / (1261 - 266);
        const pulse = 1 + wv(T.rural + yk * 1.6) + wv(T.wherever + (1 - yk) * 0.7);
        e.setAttribute("transform", `translate(${tip[0]} ${tip[1] + dy}) scale(${(sc * pulse).toFixed(3)}) translate(${-tip[0]} ${-tip[1]})`);
        e.style.opacity = String(cl(lt * 10) * dim);
      }
    } catch (e) { console.log("FXERR", String(e)); }
  });

  // couvercle bleu du hook : glisse vers le haut (sans cadre ni zoom), la scène entre en même temps
  const m = eio(prog(t, EXP0, 0.8));
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} dangerouslySetInnerHTML={svg ? { __html: svg } : undefined} />
      {t < EXP0 + 0.9 && <Hook t={t} m={m} />}
      <Overlay t={t} />
      <Sequence from={Math.round(END * FPS)} durationInFrames={150}><OutroW /></Sequence>
    </AbsoluteFill>
  );
};
export const CamionMap: React.FC = () => <FontLoader><Inner /></FontLoader>;

const FONTF = "GEPF, Cairo, sans-serif";
/* ───────────────────────── hook : alerte klaxon de camion ───────────────────────── */
// klaxon de camion fourni par l'utilisateur (SVG, couleurs CGEP)
const HornIcon: React.FC = () => (
  <g transform="scale(0.3) translate(-1010 -1000)">
      <path fill="#db4041" d="M833.9,959.5v81h-29.7c-50.9,0-98.1,25.1-128.3,66.2-34.1,46.4-89.9,75.9-152.4,73.6-93.1-3.5-169.1-78.7-173.3-171.8-4.8-103.5,77.8-188.9,180.2-188.9s113.2,29.3,146,74.4c29.6,40.6,76,65.6,126.2,65.6h31.2" />
      <path fill="#c1333a" d="M833.9,959.5v81h-29.7c-50.9,0-98.1,25.1-128.3,66.2-34.1,46.4-89.9,76-152.4,73.6-45.3-1.7-86.5-20.4-117.4-49.8,25.9,12.1,55.3,19.4,86.4,20.4,68.8,2.2,130.1-25.8,167.7-69.9,23.6-27.8,62-47.9,102.5-57.1,27.5-6.3,48.1-29.4,51.9-57.4.4-3.2.9-5.6,1.4-7h18Z" />
      <path fill="#db4041" d="M854.2,954v92h-26c-5.2,0-9.5-20.6-9.5-46s4.2-46,9.5-46h26Z" />
      <path fill="#db4041" d="M854.2,967v29.4h-31.7c.1-11.5,1.2-21.9,2.8-29.4h28.9Z" />
      <path fill="#db4041" d="M854.2,1006.4v39.6h-22.3c-4.8,0-8.7-17.3-9.4-39.6h31.6Z" />
      <ellipse fill="#db4041" cx="854.2" cy="1000" rx="12.5" ry="46" />
      <path fill="#19226d" stroke="#041335" strokeWidth="3" d="M1566.7,743.3v513.4c-104-113.6-218.3-221.9-712.5-221.9s-6.7-15.6-6.7-34.8,3-34.8,6.7-34.8c494.2,0,608.5-108.4,712.5-221.9Z" />
      <path fill="#090b28" d="M1566.7,771.2v38.3c-106.8,89.6-232.9,173.3-718.7,177.2.3-4,.8-7.6,1.3-10.6,484.8-4.7,610.7-101.4,717.4-204.8Z" />
      <path fill="#19226d" stroke="#041335" strokeWidth="3" d="M1566.7,743.3v513.4c-2.4-2.7-4.9-5.3-7.3-8-1.6-1.7-3.1-3.3-4.7-5-5-5.4-10.1-10.8-15.3-16.1-2.2-2.3-4.5-4.6-6.8-6.9-.3-.3-.6-.6-.9-.9l-2.6-2.6c-3.7-3.7-7.5-7.4-11.4-11.1-.8-.8-1.7-1.6-2.5-2.4-7.4-6.9-15-13.7-23-20.4-2-1.7-4-3.4-6.1-5-2-1.7-4.1-3.3-6.2-5-99.2-78-256.4-138.5-625.7-138.5s-3.9-4.9-5.2-12.6c165.7,1.1,292.7,9.5,392.4,23.2,117.6,16.1,224.7-69.2,234.8-187.4,1.1-12.8,2.3-23.6,3.7-31.2,33.5-26.4,60.5-54.7,86.8-83.4Z" />
      <path fill="#19226d" stroke="#041335" strokeWidth="3" d="M1566.7,1304.4c-54.7,0-83.3-153.1-83.3-304.4s28.6-304.4,83.3-304.4,83.3,153.1,83.3,304.4-28.6,304.4-83.3,304.4Z" />
      <path fill="#090b28" d="M1501.3,1000c0,113.2,15.4,227.5,45.3,282.4-36.1-39.9-54.8-161.8-54.8-282.4s18.7-242.5,54.8-282.4c-29.9,55-45.3,169.2-45.3,282.4Z" />
      <ellipse fill="#19226d" stroke="#041335" strokeWidth="3" cx="1575.2" cy="1000" rx="63.4" ry="276.8" />
      <path fill="#19226d" stroke="#041335" strokeWidth="3" d="M1630.5,864.7c-31.4,20.7-68.7,39.8-116,56.2,1.2-18.5,2.9-36.3,5-52.9,41.1-17.3,73.8-36.9,101.9-57.6,3.5,16.4,6.6,34.6,9.2,54.3Z" />
      <path fill="#19226d" stroke="#041335" strokeWidth="3" d="M1629,1146.4c-11.2,78.3-31.1,130.4-53.8,130.4s-51-76.8-59.7-184.1c45.5,15.7,82.3,33.8,113.5,53.7Z" />
      <path fill="#c1333a" d="M527.3,836.8c-29.1,0-62.2,8.1-94.5,29.1-88.3,58.5-90.1,162.1-54,175.5,5.6,2.4,11.5,3.5,17.7,3.5,33.1,0,73.5-31.3,116.1-57.3,48.3-34,102.4-62.2,102.6-101.3,1.4-24.5-37-49.5-88-49.5" />
  </g>
);
const Horn: React.FC<{ t: number }> = ({ t }) => {
  const pop = elastic(prog(t, 0.0, 0.45), 1.5, 0.45);
  const honk = t > 0.05 && t < HORN - 0.1;                            // « piiiip » : l'icône vibre pendant le klaxon
  const shake = honk ? Math.sin(t * 70) * 2.6 : 0; const pulse = honk ? 1 + 0.045 * Math.sin(t * 30) : 1;
  const rings = [0, 0.22, 0.44].map((d) => { const u = ((t - 0.05 - d) % 0.9) / 0.9; return t > 0.05 + d && t < HORN + 0.35 ? u : -1; });
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(540 860)`}>
        {rings.map((u, k) => u >= 0 ? <circle key={k} r={230 + 250 * u} fill="none" stroke="#fff" strokeWidth={8 * (1 - u) + 1} opacity={0.65 * (1 - u)} /> : null)}
        <g transform={`scale(${pop * pulse}) rotate(${shake})`}>
          <circle r={230} fill="#fff" />
          <circle r={230} fill="none" stroke={RED} strokeWidth={16} />
          <HornIcon />
        </g>
      </g>
    </svg>
  );
};
const Hook: React.FC<{ t: number; m: number }> = ({ t, m }) => {
  const f = 1 - prog(t, EXP0 - 0.05, 0.3);
  const a1 = elastic(prog(t, L1, 0.55), 1.25, 0.5), a2 = elastic(prog(t, L2, 0.55), 1.25, 0.5);
  const blink = 0.55 + 0.45 * Math.sin(t * 9);
  return (
    <div style={{ position: "absolute", inset: 0, background: NAVY, transform: `translateY(${(-m * 1960).toFixed(1)}px)`, overflow: "hidden" }}>
      <Horn t={t} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1230, textAlign: "center", opacity: cl((t - 0.3) * 4) * f }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 16, border: "3px solid rgba(255,255,255,0.7)", borderRadius: 40, padding: "10px 34px", color: "#fff", fontFamily: FONTF, fontWeight: 700, fontSize: 34, letterSpacing: 3 }}><span style={{ width: 18, height: 18, borderRadius: 9, background: RED, opacity: blink, display: "inline-block" }} />LIVRAISON EN ROUTE</span>
      </div>
      <div style={{ opacity: f }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 440, textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: 92, color: "#fff", transform: `scale(${a1})`, opacity: prog(t, L1, 0.12) }}>سلعة متاعك توصل</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center", direction: "rtl", transform: `scale(${a2})`, opacity: prog(t, L2, 0.12) }}>
          <span style={{ display: "inline-block", background: RED, color: "#fff", borderRadius: 40, padding: "6px 44px", fontFamily: FONTF, fontWeight: 800, fontSize: 88 }}>لوين إنت موجود !</span>
        </div>
      </div>
      {/* liseré rouge sur le bord inférieur du couvercle */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 18, background: RED }} />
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
// mots clés dans de grandes pastilles (sans icône)
const Word: React.FC<{ t: number; t0: number; t1: number; text: string; bg: string; color?: string; border?: string; size?: number; y?: number }> = ({ t, t0, t1, text, bg, color = "#fff", border, size = 110, y = 600 }) => {
  if (t < t0 || t > t1) return null;
  const a = elastic(prog(t, t0, 0.5), 1.5, 0.5); const out = 1 - prog(t, t1 - 0.2, 0.2);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: cl(a * 2) * out, transform: `scale(${a})` }}>
      <span style={{ display: "inline-block", background: bg, color, border: border ? `6px solid ${border}` : "none", borderRadius: size, padding: `${size * 0.08}px ${size * 0.55}px`, fontFamily: FONTF, fontWeight: 800, fontSize: size, lineHeight: 1.25, direction: "rtl", boxShadow: "0 14px 34px rgba(25,34,109,0.28)" }}>{text}</span>
    </div>
  );
};
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const showD = t >= T.line1 - 0.05 && t < END - 0.1;
  const tl = (t0: number, text: string, y: number, size: number, color: string) => { const a = elastic(prog(t, t0, 0.5), 1.3, 0.5); return <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", direction: "rtl", fontFamily: FONTF, fontWeight: 800, fontSize: size, color, transform: `scale(${a})`, opacity: cl(a * 2) }}>{text}</div>; };
  const zp = elastic(prog(t, T.zag, 0.55), 1.4, 0.5); const zr = ((t - T.zag) % 1.4) / 1.4; const zOut = 1 - prog(t, T.dim, 0.3);
  return (
    <>
      {/* usine de fabrication (Zaghouan) : icône bleue */}
      {t >= T.zag && zOut > 0 && <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: zOut }}><g transform={`translate(${ORG[0]} ${ORG[1]}) scale(${zp})`}>
        <circle r={36 + 46 * zr} fill="none" stroke={NAVY} strokeWidth={4} opacity={0.5 * (1 - zr)} />
        <circle r={48} fill="#fff" stroke={NAVY} strokeWidth={6} />
        <g fill={NAVY} transform="scale(1.05)"><path d="M-24 20 V-8 L-10 -1 V-9 L5 -1 V-9 L24 -1 V20 Z" /><path d="M13 -3 V-28 H22 V-3 Z" /><g fill="#fff"><rect x={-17} y={5} width={8} height={8} /><rect x={-4} y={5} width={8} height={8} /><rect x={9} y={5} width={8} height={8} /></g></g>
      </g></svg>}
      <Banner t={t} />
      <Pill x={ORG[0]} y={ORG[1] + 100} text="مصنع زغوان" t={t} t0={T.zag + 0.2} t1={T.zag + 1.45} w={250} size={36} />
      <Word t={t} t0={T.rural} t1={T.city - 0.02} text="ريف" bg={NAVY} />
      <Word t={t} t0={T.city} t1={T.wherever - 0.02} text="مدينة" bg={RED} />
      <Word t={t} t0={T.wherever} t1={T.endC} text="وين ما تكون" bg="#fff" color={NAVY} border={NAVY} size={92} />
      {showD && <div style={{ opacity: 1 - prog(t, END - 0.35, 0.25) }}>
        {tl(T.line1, "سلعة متاعك توصلك", 620, 78, NAVY)}
        {t < T.quality - 0.02 && t >= T.time && <>{tl(T.time, "في وقتها", 740, 116, RED)}</>}
        {t >= T.quality - 0.02 && tl(T.quality, "و مضمونة", 740, 116, NAVY)}
        {t >= T.time && t < T.quality - 0.02 && <Clock t={t - T.time} />}
        {t >= T.quality - 0.02 && <Shield t={t - T.quality} />}
      </div>}
    </>
  );
};
const Clock: React.FC<{ t: number }> = ({ t }) => { const p = elastic(prog(t, 0, 0.5), 1.3, 0.5); return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><g transform={`translate(540 500) scale(${p * 0.85})`}><circle r={64} fill="#fff" stroke={NAVY} strokeWidth={10} /><path d={`M0 -36 V0 L${28 * Math.cos(t * 8)} ${28 * Math.sin(t * 8)}`} stroke={RED} strokeWidth={10} strokeLinecap="round" fill="none" /><circle r={8} fill={NAVY} /></g></svg>; };
const Shield: React.FC<{ t: number }> = ({ t }) => { const p = elastic(prog(t, 0, 0.5), 1.3, 0.5); const tick = prog(t, 0.25, 0.4); return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><g transform={`translate(540 500) scale(${p * 0.85})`}><path d="M0 -70 L58 -48 V6 Q58 52 0 78 Q-58 52 -58 6 V-48 Z" fill={NAVY} /><path d="M-26 4 L-8 24 L28 -20" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - tick} /></g></svg>; };
const OutroW: React.FC = () => { const f = useCurrentFrame(); return <div style={{ position: "absolute", inset: 0, background: "#fff" }}><div style={{ position: "absolute", inset: 0, opacity: Math.min(1, f / 10) }}><Outro t={f / FPS} /></div></div>; };
