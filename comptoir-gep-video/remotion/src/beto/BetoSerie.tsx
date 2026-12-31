import React, { useEffect, useState } from "react";
import { AbsoluteFill, Sequence, OffthreadVideo, useCurrentFrame, interpolate, staticFile, delayRender, continueRender } from "remotion";
import { FontLoader } from "../fonts";
import { Outro } from "../Outro";
import { FONT } from "../lib";
import { StockScene, PlanRiskScene2, FactoryScene2, SizesScene2, PoseScene } from "./BetoIso2";
import { StickScene } from "./BetoStick";
import { Beto, BetoState, useRig } from "./Beto";
import { DUR_PART1, VIS_PART1, DUR_VID1, VIS_VID1, DUR_VID2, VIS_VID2, DUR_VID3, VIS_VID3, DUR_VID4, VIS_VID4, DUR_VID5, VIS_VID5, DUR_VID6, VIS_VID6 } from "./serie_data";
import { FPS, NAVY, RED, BLUE, SKY, T2, T3, cl, eo, eio, ei, elastic, prog, VIS_MAP, POSES, Logo, Spark, Burst, Ring, KT, MorphPill, Check, StatCard, Stripes, Particles } from "./BetoV5";

// Série « Béto » : 3 vidéos. Hook + part1 (voix fixe) identiques, puis la voix propre à chaque vidéo, carton final, outro.
export const SP = 1.25;               // voix d'intro accélérée ×1,25
export const T0 = 4.85;                // début de la voix propre à chaque vidéo
const HOOK_CHUNKS: [number, number][] = [[0.14, 1.32], [1.58, 3.33], [4.33, 5.56]];
type Ep = { dur: number; vis: string; chunks: [number, number][] };
const EPS: Record<number, Ep> = {
  1: { dur: DUR_VID1, vis: VIS_VID1, chunks: [[0.14, 2.51], [2.84, 4.33], [4.62, 6.12], [6.4, 6.97], [7.54, 8.03], [8.48, 9.18], [9.45, 10.24]] },
  2: { dur: DUR_VID2, vis: VIS_VID2, chunks: [[0.15, 3.45], [3.69, 4.64], [5.04, 6.86], [7.25, 8.16], [8.41, 9.26], [9.62, 10.23], [10.56, 12.07], [12.34, 13.48]] },
  4: { dur: DUR_VID4, vis: VIS_VID4, chunks: [[0.1, 2.75], [3.1, 4.13], [4.48, 8.63], [8.82, 9.36], [9.65, 10.71], [10.88, 11.89]] },
  5: { dur: DUR_VID4, vis: VIS_VID4, chunks: [[0.1, 2.75], [3.1, 4.13], [4.48, 8.63], [8.82, 9.36], [9.65, 10.71], [10.88, 11.89]] },
  6: { dur: DUR_VID4, vis: VIS_VID4, chunks: [[0.1, 2.75], [3.1, 4.13], [4.48, 8.63], [8.82, 9.36], [9.65, 10.71], [10.88, 11.89]] },
  8: { dur: DUR_VID6, vis: VIS_VID6, chunks: [[0.1, 3.39], [3.87, 5.68], [6.05, 7.39], [7.96, 11.62], [12.02, 13.67], [13.92, 15.09]] },
  7: { dur: DUR_VID5, vis: VIS_VID5, chunks: [[1.3, 3.34], [3.7, 6.12], [6.43, 10.19], [10.43, 13.16], [13.39, 16.56]] },
  3: { dur: DUR_VID3, vis: VIS_VID3, chunks: [[0.14, 3.27], [3.61, 4.51], [4.73, 6.52], [6.85, 8.36], [8.81, 10.55], [10.91, 12.88]] },
};
export const closeStart = (ep: number) => T0 + EPS[ep].dur + 0.1;
export const closeEnd = (ep: number) => closeStart(ep) + 2.4;
export const totalFrames = (ep: number) => Math.ceil((closeEnd(ep) + 5) * FPS);

const BEAT = 60 / 112;
const ST = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
const PALE = "#e4e9fb", PALE2 = "#eef0fa", WATER = "#9fb4f5";
const Dr = (d: string, p: number, c = NAVY, w = 8, fill = "none") => <path d={d} pathLength={1} strokeDasharray="1 1.02" strokeDashoffset={1 - cl(p)} stroke={c} strokeWidth={w} fill={fill} {...ST} />;

// ───────── enveloppe de scène : entrée douce + sortie ─────────
const Sc: React.FC<{ t: number; t0: number; t1: number; children: (lt: number) => React.ReactNode }> = ({ t, t0, t1, children }) => {
  if (t < t0 || t > t1 + 0.25) return null;
  const a = eo(prog(t, t0, 0.35)), o = 1 - prog(t, t1, 0.25);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} opacity={a * o}>
      <g transform={`translate(540 860) scale(${0.92 + 0.08 * a}) translate(-540 -860) translate(0 20)`}>{children(t - t0)}</g>
    </svg>
  );
};

// ───────── briques de dessin ─────────
const Slab: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 480, h = 84 }) => (
  <g>
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={16} fill={PALE} stroke={NAVY} strokeWidth={7} />
    {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={x - w / 2 + ((i + 0.5) * w) / 7} cy={y} r={h * 0.29} fill="#fff" stroke={NAVY} strokeWidth={4} />)}
  </g>
);
const Block: React.FC<{ x: number; y: number; w: number; h?: number; fill?: string }> = ({ x, y, w, h = 52, fill = "#fff" }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={5} fill={fill} stroke={NAVY} strokeWidth={5} />
    {[0.28, 0.62].map((k, i) => <rect key={i} x={x + w * k - 9} y={y + 13} width={18} height={h - 26} rx={4} fill={PALE2} stroke={NAVY} strokeWidth={3} />)}
  </g>
);

// grue qui pose une dalle alvéolée (7 alvéoles) sur deux murs
const CraneScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const d = eio(prog(lt, 0.2, 1.3)); const y = 700 + (968 - 700) * d; const land = prog(lt, 1.5, 0.45); const sq = 1 - 0.1 * Math.sin(Math.PI * land) * (1 - land);
    const rel = prog(lt, 1.55, 0.4); const hy = y - 62 - 150 * eo(rel);
    return (
      <g>
        <path d="M150 1110 H930" stroke={NAVY} strokeWidth={8} {...ST} />
        <rect x={868} y={600} width={26} height={510} fill={PALE} stroke={NAVY} strokeWidth={6} />
        <path d="M150 600 H930 M868 600 L930 600 M868 640 L760 600" stroke={NAVY} strokeWidth={9} {...ST} fill="none" />
        <rect x={930 - 40} y={586} width={30} height={30} rx={4} fill={RED} />
        <rect x={510} y={600} width={60} height={26} rx={6} fill={RED} />
        <path d={`M540 626 V${hy}`} stroke={NAVY} strokeWidth={5} />
        <path d={`M540 ${hy} L${540 - 190} ${y - 40} M540 ${hy} L${540 + 190} ${y - 40}`} stroke={NAVY} strokeWidth={4} opacity={1 - rel} {...ST} />
        <circle cx={540} cy={hy} r={13} fill="#fff" stroke={NAVY} strokeWidth={6} />
        <rect x={228} y={1010} width={130} height={100} fill={PALE} stroke={NAVY} strokeWidth={6} />
        <rect x={722} y={1010} width={130} height={100} fill={PALE} stroke={NAVY} strokeWidth={6} />
        <g transform={`translate(540 ${y + 42}) scale(${1 + 0.06 * (1 - sq) * 6} ${sq}) translate(-540 ${-(y + 42)})`}><Slab x={540} y={y} /></g>
      </g>
    );
  }}</Sc>
);

// espace qui s'agrandit (vue de dessus)
const OpenScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const e = elastic(prog(lt, 0.15, 0.9), 1.15, 0.6); const w = 380 + 440 * e, h = 240 + 260 * e; const cx = 540, cy = 850;
    const A: React.FC<{ x1: number; y1: number; x2: number; y2: number }> = ({ x1, y1, x2, y2 }) => <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={RED} strokeWidth={9} {...ST} markerStart="url(#ah)" markerEnd="url(#ah)" />;
    return (
      <g>
        <defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10Z" fill={RED} /></marker></defs>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={10} fill={PALE2} stroke={NAVY} strokeWidth={14} />
        <rect x={cx - w / 2 + 14} y={cy - h / 2 + 14} width={w - 28} height={h - 28} fill="none" stroke={T2} strokeWidth={4} strokeDasharray="14 12" />
        <g opacity={cl(prog(lt, 0.7, 0.3))}><A x1={cx - w / 2 + 40} y1={cy} x2={cx + w / 2 - 40} y2={cy} /><A x1={cx} y1={cy - h / 2 + 40} x2={cx} y2={cy + h / 2 - 40} /></g>
      </g>
    );
  }}</Sc>
);

// cloisons qui changent de place (vue de dessus)
const PartScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const X = 130, Y = 600, W = 820, H = 500;
    const mix = (a: number[], i0 = 0.5) => { const p1 = eio(prog(lt, i0, 0.5)), p2 = eio(prog(lt, i0 + 0.8, 0.5)); return a[0] + (a[1] - a[0]) * p1 + (a[2] - a[1]) * p2; };
    const v1 = mix([-230, -90, -300]), v2 = mix([130, 230, 40]), hy = mix([20, -110, 130]);
    const cx = X + W / 2, cy = Y + H / 2; const wl = { stroke: NAVY, strokeWidth: 16, strokeLinecap: "butt" as const };
    return (
      <g>
        <rect x={X} y={Y} width={W} height={H} rx={8} fill={PALE2} stroke={NAVY} strokeWidth={14} />
        <path d={`M${cx + v1} ${Y} V${Y + H}`} {...wl} />
        <path d={`M${cx + v2} ${Y} V${Y + H}`} {...wl} />
        <path d={`M${cx + v2} ${cy + hy} H${X + W}`} {...wl} />
        <g opacity={prog(lt, 0.4, 0.2) * (1 - prog(lt, 2.0, 0.3))}><path d={`M${cx + v1 - 40} ${cy - 40} h80`} stroke={RED} strokeWidth={8} {...ST} strokeDasharray="14 12" /></g>
        {[0, 1, 2].map((i) => <Spark key={i} x={X + 70 + i * 340} y={Y - 36 + 8 * Math.sin(lt * 5 + i)} r={16} c={RED} o={0.9} />)}
      </g>
    );
  }}</Sc>
);

// plan du bureau d'études (feuille bleu marine, traits blancs)
const PlanScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const X = 200, Y = 610, W = 680, H = 460; const s = elastic(prog(lt, 0.05, 0.6), 1.1, 0.55);
    return (
      <g transform={`translate(540 ${Y + H / 2}) scale(${s}) translate(-540 ${-(Y + H / 2)})`}>
        <rect x={X} y={Y} width={W} height={H} rx={26} fill={NAVY} />
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${X + 30} ${Y + 40 + i * 62} H${X + W - 30}`} stroke="#fff" strokeWidth={1.5} opacity={0.12} />)}
        {Dr(`M${X + 70} ${Y + 80} H${X + W - 70} V${Y + H - 80} H${X + 70} Z`, prog(lt, 0.4, 0.9), "#fff", 7)}
        {Dr(`M${X + 260} ${Y + 80} V${Y + H - 80}`, prog(lt, 1.0, 0.5), "#fff", 7)}
        {Dr(`M${X + 470} ${Y + 80} V${Y + 250} H${X + W - 70}`, prog(lt, 1.3, 0.5), "#fff", 7)}
        {Dr(`M${X + 70} ${Y + H - 40} H${X + W - 70}`, prog(lt, 1.7, 0.5), RED, 7)}
        <circle cx={X + W - 46} cy={Y + 46} r={16} fill={RED} />
      </g>
    );
  }}</Sc>
);

// ───────── vidéo 2 : piscine BAB ─────────
const PoolScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const GY = 1090, LX = 230, RX = 770, BW = 80, BH = 52;
    const slab = prog(lt, 0.1, 0.5);
    const blocks: React.ReactNode[] = [];
    for (let r = 0; r < 5; r++) for (const side of [0, 1]) {
      const k = r * 2 + side; const ta = 0.5 + k * 0.17; const p = prog(lt, ta, 0.4); if (p <= 0) continue;
      const fall = (1 - eo(p)) * -240; blocks.push(<g key={k} transform={`translate(0 ${fall})`} opacity={cl(p * 4)}><Block x={side ? RX : LX} y={GY - 40 - (r + 1) * BH} w={BW} fill={(r + side) % 2 ? PALE : "#fff"} /></g>);
    }
    const rebar = prog(lt, 2.0, 0.7); const pour = prog(lt, 2.7, 0.7);
    return (
      <g>
        <path d={`M120 ${GY} H960`} stroke={NAVY} strokeWidth={8} {...ST} />
        <rect x={LX} y={GY - 40} width={RX + BW - LX} height={40} fill={PALE} stroke={NAVY} strokeWidth={6} opacity={slab} transform={`translate(0 ${(1 - slab) * 30})`} />
        {blocks}
        {[0, 1].map((s) => <g key={s}>{Dr(`M${(s ? RX : LX) + 28} ${GY - 40 - 5 * BH + 8} V${GY - 56}`, rebar, RED, 7)}{Dr(`M${(s ? RX : LX) + 56} ${GY - 40 - 5 * BH + 8} V${GY - 56}`, rebar, RED, 7)}</g>)}
        {Dr(`M${LX + 20} ${GY - 22} H${RX + BW - 20}`, rebar, RED, 6)}
        <g opacity={pour > 0 && pour < 1 ? 1 : 0}>
          <path d={`M${LX + 20} ${GY - 40 - 5 * BH - 90} h110 l-34 52 h-42Z`} fill={NAVY} />
          <rect x={LX + 66} y={GY - 40 - 5 * BH - 38} width={14} height={38 + 60 * pour} fill={BLUE} />
        </g>
        <rect x={LX + 4} y={GY - 40 - 5 * BH * pour} width={BW - 8} height={5 * BH * pour} fill={T2} opacity={0.65} />
        <rect x={RX + 4} y={GY - 40 - 5 * BH * pour} width={BW - 8} height={5 * BH * pour} fill={T2} opacity={0.65} />
      </g>
    );
  }}</Sc>
);
// pile de planches (coffrage) barrée puis qui disparaît
const PlankScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const gone = prog(lt, 0.9, 0.3); const x = prog(lt, 0.45, 0.35);
    return (
      <g>
        <path d="M150 1090 H930" stroke={NAVY} strokeWidth={8} {...ST} />
        <g transform={`translate(540 ${1040}) scale(${1 - gone}) translate(-540 -1040)`}>
          {Array.from({ length: 6 }, (_, i) => <g key={i} transform={`rotate(${(i % 3 - 1) * 2.5} 540 ${1060 - i * 44})`}><rect x={300 + (i % 2) * 20} y={1050 - i * 44} width={440} height={38} rx={6} fill={i % 2 ? PALE : "#fff"} stroke={NAVY} strokeWidth={6} /><path d={`M${330 + (i % 2) * 20} ${1069 - i * 44} H${700}`} stroke={T3} strokeWidth={3} /></g>)}
          <g opacity={x}>{Dr("M390 760 L690 1010 M690 760 L390 1010", x, RED, 22)}</g>
        </g>
      </g>
    );
  }}</Sc>
);
// calendrier rangé : les jours se cochent
const CalScene: React.FC<{ t: number; t0: number; t1: number; days?: number; strike?: boolean }> = ({ t, t0, t1, days = 20, strike = false }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const X = 230, Y = 660, CW = 86, CH = 78; const done = Math.floor(lt / 0.09);
    return (
      <g>
        <rect x={X - 20} y={Y - 80} width={7 * CW + 40} height={4 * CH + 130} rx={30} fill="#fff" stroke={NAVY} strokeWidth={8} />
        <rect x={X - 20} y={Y - 80} width={7 * CW + 40} height={62} rx={30} fill={strike ? NAVY : RED} /><rect x={X - 20} y={Y - 40} width={7 * CW + 40} height={24} fill={strike ? NAVY : RED} />
        {Array.from({ length: 28 }, (_, i) => {
          const c = i % 7, r = Math.floor(i / 7); const on = i < Math.min(done, days);
          const cx = X + c * CW + CW / 2, cy = Y + 40 + r * CH;
          return (
            <g key={i}>
              <rect x={cx - 33} y={cy - 28} width={66} height={56} rx={14} fill={on ? (strike ? PALE2 : NAVY) : PALE2} />
              {on && !strike && <path d={`M${cx - 15} ${cy} l11 11 l20 -22`} stroke="#fff" strokeWidth={7} fill="none" {...ST} />}
              {on && strike && <path d={`M${cx - 20} ${cy - 16} L${cx + 20} ${cy + 16} M${cx + 20} ${cy - 16} L${cx - 20} ${cy + 16}`} stroke={RED} strokeWidth={7} {...ST} />}
            </g>
          );
        })}
      </g>
    );
  }}</Sc>
);
// membrane d'étanchéité + l'eau monte
const WaterScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const GY = 1090, LX = 230, RX = 770, BW = 80, TOP = GY - 40 - 5 * 52; const mem = prog(lt, 0.15, 0.9); const w = eio(prog(lt, 1.2, 1.3));
    const lvl = (GY - 40 - TOP - 30) * w; const wy = GY - 40 - lvl;
    return (
      <g>
        <path d={`M120 ${GY} H960`} stroke={NAVY} strokeWidth={8} {...ST} />
        <rect x={LX} y={GY - 40} width={RX + BW - LX} height={40} fill={PALE} stroke={NAVY} strokeWidth={6} />
        {Array.from({ length: 5 }, (_, r) => [0, 1].map((s) => <Block key={`${r}${s}`} x={s ? RX : LX} y={GY - 40 - (r + 1) * 52} w={BW} fill={(r + s) % 2 ? PALE : "#fff"} />))}
        <clipPath id="pc"><rect x={LX + BW} y={TOP} width={RX - LX - BW} height={GY - 40 - TOP} /></clipPath>
        <g clipPath="url(#pc)">
          <path d={`M${LX + BW} ${wy} q40 -${14} 80 0 t80 0 t80 0 t80 0 t80 0 V${GY - 40} H${LX + BW}Z`} fill={WATER} opacity={0.85} transform={`translate(${-30 * Math.sin(lt * 3)} 0)`} />
        </g>
        {Dr(`M${LX + BW} ${TOP + 6} V${GY - 40} H${RX} V${TOP + 6}`, mem, RED, 12)}
      </g>
    );
  }}</Sc>
);
// ingénieur : note de calcul validée
const EngScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const s = elastic(prog(lt, 0.05, 0.6), 1.2, 0.55); const X = 270, Y = 600, W = 540, H = 470;
    return (
      <g transform={`translate(540 ${Y + H / 2}) scale(${s}) translate(-540 ${-(Y + H / 2)})`}>
        <rect x={X} y={Y} width={W} height={H} rx={30} fill="#fff" stroke={NAVY} strokeWidth={9} />
        <rect x={X + W / 2 - 90} y={Y - 26} width={180} height={52} rx={18} fill={NAVY} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={X + 50} y={Y + 80 + i * 66} width={(i === 3 ? 250 : 440) * eo(prog(lt, 0.4 + i * 0.15, 0.4))} height={20} rx={10} fill={i === 3 ? RED : T2} />)}
        <g transform={`translate(${X + W - 130} ${Y + H - 120})`} opacity={cl(prog(lt, 1.1, 0.2) * 3)}><circle r={66} fill={NAVY} transform={`scale(${elastic(prog(lt, 1.1, 0.5), 1.2, 0.5)})`} /><path d="M-26 2 L-8 20 L28 -18" stroke="#fff" strokeWidth={13} fill="none" {...ST} strokeDasharray={1} pathLength={1} strokeDashoffset={1 - cl((lt - 1.3) * 2.5)} /></g>
      </g>
    );
  }}</Sc>
);

// ───────── vidéo 3 : plusieurs chantiers ─────────
const SitesScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => (
    <g>
      {[0, 1, 2].map((i) => {
        const cx = 215 + i * 325; const p = elastic(prog(lt, 0.1 + i * 0.25, 0.6), 1.2, 0.55); const ring = (lt * 1.6 + i * 0.3) % 1;
        const sh = Math.sin(lt * 30 + i) * 4 * (lt > 1.0 + i * 0.3 ? 1 : 0);
        return (
          <g key={i} transform={`translate(${cx} 900) scale(${p}) translate(${-cx} -900)`}>
            <rect x={cx - 125} y={720} width={250} height={340} rx={26} fill="#fff" stroke={NAVY} strokeWidth={7} />
            <path d={`M${cx - 125} 1000 H${cx + 125}`} stroke={NAVY} strokeWidth={6} />
            <rect x={cx - 70} y={880} width={96} height={120} fill={PALE} stroke={NAVY} strokeWidth={5} />
            {[0, 1].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={cx - 56 + c * 44} y={896 + r * 46} width={26} height={30} fill="#fff" stroke={NAVY} strokeWidth={3} />))}
            <path d={`M${cx + 70} 1000 V770 H${cx - 80}`} stroke={NAVY} strokeWidth={7} {...ST} fill="none" /><rect x={cx - 90} y={766} width={28} height={16} fill={RED} />
            <g transform={`translate(${cx + sh} 640)`}>
              <circle r={50 + 40 * ring} fill="none" stroke={RED} strokeWidth={6 * (1 - ring)} opacity={0.7 * (1 - ring)} />
              <rect x={-30} y={-46} width={60} height={92} rx={13} fill={NAVY} /><rect x={-23} y={-34} width={46} height={62} rx={5} fill="#fff" /><circle cy={37} r={4} fill="#fff" />
            </g>
          </g>
        );
      })}
    </g>
  )}</Sc>
);
// camion (SVG fourni) qui arrive avec les dalles
const TruckScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  const [h] = useState(() => delayRender("camion"));
  useEffect(() => { const im = new Image(); im.onload = im.onerror = () => continueRender(h); im.src = staticFile("beto/camion_gep.svg"); }, [h]);
  return (
    <Sc t={t} t0={t0} t1={t1}>{(lt) => {
      const d = eo(prog(lt, 0.0, 0.95)); const x = -1000 * (1 - d); const bump = Math.sin(lt * 26) * 3 * (1 - d); const W = 880, Hh = (W * 161.92) / 569;
      return (
        <g transform={`translate(${x} ${bump})`}>
          <path d="M-200 1088 H1300" stroke={NAVY} strokeWidth={8} {...ST} />
          {[0, 1, 2].map((i) => <path key={i} d={`M${-60 - i * 120} ${1040 + i * 18} h${70 + i * 24}`} stroke={T2} strokeWidth={8} strokeLinecap="round" opacity={1 - d} />)}
          <image href={staticFile("beto/camion_gep.svg")} x={100} y={1088 - Hh + 4} width={W} height={Hh} />
        </g>
      );
    }}</Sc>
  );
};
// planning : trois barres rangées en escalier
const GanttScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const cols = [NAVY, RED, BLUE]; const X = 200, W = 700;
    return (
      <g>
        <rect x={X - 50} y={640} width={W + 100} height={440} rx={34} fill="#fff" stroke={NAVY} strokeWidth={8} />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${X + (i * W) / 5} 680 V1040`} stroke={T2} strokeWidth={3} strokeDasharray="8 10" />)}
        {[0, 1, 2].map((i) => { const p = eo(prog(lt, 0.2 + i * 0.3, 0.6)); const bx = X + i * 140; const bw = 330;
          return <g key={i}><rect x={bx + (1 - p) * (i % 2 ? 600 : -600)} y={700 + i * 120} width={bw} height={78} rx={39} fill={cols[i]} /><circle cx={X - 8} cy={739 + i * 120} r={0} /></g>; })}
        <g transform="translate(790 1020)" opacity={cl(prog(lt, 1.3, 0.3))}><circle r={44} fill={NAVY} transform={`scale(${elastic(prog(lt, 1.3, 0.5), 1.2, 0.5)})`} /><path d="M-18 2 L-5 15 L19 -13" stroke="#fff" strokeWidth={9} fill="none" {...ST} /></g>
      </g>
    );
  }}</Sc>
);
// livraison avant la date limite
const EarlyScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const X = 170, W = 740, Y = 930; const p = eio(prog(lt, 0.3, 1.2)); const dl = X + W; const end = X + 0.72 * W * p;
    return (
      <g>
        <path d={`M${X} ${Y} H${dl + 20}`} stroke={NAVY} strokeWidth={9} {...ST} />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${X + (i * W) / 5} ${Y - 14} V${Y + 14}`} stroke={NAVY} strokeWidth={6} />)}
        <rect x={X} y={Y - 90} width={Math.max(1, end - X)} height={50} rx={25} fill={BLUE} />
        <g transform={`translate(${dl} ${Y})`}><path d="M0 0 V-300" stroke={RED} strokeWidth={9} {...ST} /><path d="M0 -300 H110 L80 -255 L110 -210 H0Z" fill={RED} /></g>
        <g transform={`translate(${end} ${Y - 150})`} opacity={cl(prog(lt, 1.4, 0.3))}><circle r={52} fill={NAVY} transform={`scale(${elastic(prog(lt, 1.4, 0.5), 1.2, 0.5)})`} /><path d="M-20 2 L-6 16 L22 -14" stroke="#fff" strokeWidth={10} fill="none" {...ST} /></g>
        <path d={`M${X + 0.72 * W + 30} ${Y + 66} H${dl - 20}`} stroke={RED} strokeWidth={8} {...ST} strokeDasharray="14 12" opacity={prog(lt, 1.6, 0.3)} markerEnd="url(#ah2)" />
        <defs><marker id="ah2" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10Z" fill={RED} /></marker></defs>
      </g>
    );
  }}</Sc>
);

// ───────── Béto : pose + état ─────────
const BODY_FY = 1585;
const BODY_S = 0.778;
const BETO_IN = 5.25 / SP;                                                         // Béto n'apparaît qu'après le logo animé
const betoPose = (t: number, ep = 1) => {
  const p = prog(t, BETO_IN, 0.6); const hop = (1 - eo(p)) * 750;
  const sq = 1 + 0.12 * Math.sin(Math.PI * Math.min(1, prog(t, BETO_IN + 0.5, 0.3)));
  const k = ep === 4 || ep === 5 ? eio(prog(t, T0 + 0.05, 0.55)) : 0;      // épisode 4 : Béto glisse dans le coin bas droit
  return { x: 540 + 265 * k, fy: BODY_FY + 40 * k + hop, s: BODY_S - 0.2 * k, sy: sq > 1 ? 1 / sq : 1, sx: sq };
};

// ───────── hook : logo « Mascot-Based Title Logo » (image fournie) animé par morceaux, visible dès la 1re image ─────────
const LOGO_W = 890, LOGO_H = 979;
const pulse = (t: number, t0: number, d = 0.35) => { const p = prog(t, t0, d); return p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p) * (1 - 0.35 * p); };
export const EpBadge: React.FC<{ num: number; sc?: number; rot?: number }> = ({ num, sc = 1, rot = 0 }) => (
  <div style={{ position: "absolute", left: 540 - 150, top: 1520 - 65, width: 300, height: 130, borderRadius: 65, background: RED, border: `9px solid ${NAVY}`, boxShadow: "0 10px 0 #b02f30, 0 18px 28px rgba(25,34,109,0.25)", color: "#fff", fontFamily: "inherit", fontWeight: 900, fontSize: 92, lineHeight: "112px", textAlign: "center", transform: `scale(${sc}) rotate(${rot}deg)`, letterSpacing: 2 }}>#{num}</div>
);
const LogoHook: React.FC<{ t: number; num: number }> = ({ t: tr, num }) => {
  const t = tr * SP;
  const [h] = useState(() => delayRender("logo hook"));
  useEffect(() => { const im = new Image(); im.onload = im.onerror = () => continueRender(h); im.src = staticFile("beto/logo_hook.png"); }, [h]);
  if (t > 5.75) return null;
  const Wd = 860, k = Wd / LOGO_W, Hd = LOGO_H * k, cx = 540, cy = 905;
  const ent = elastic(prog(t, 0, 0.65), 1.4, 0.5); const exit = ei(prog(t, 5.0, 0.4));
  const sc = (0.86 + 0.14 * ent) * (1 + 0.07 * prog(t, 5.0, 0.15) * (1 - prog(t, 5.15, 0.25))) * (1 - exit);
  const rot = (1 - eo(prog(t, 0, 0.7))) * -7 + 1.1 * Math.sin(t * 2.2);
  const fl = 9 * Math.sin(t * 2.7);
  const T = (y0: number, y1: number, tf: string, org: string) => ({ position: "absolute" as const, inset: 0, clipPath: `inset(${(y0 / LOGO_H) * 100}% 0 ${100 - (y1 / LOGO_H) * 100}% 0)`, transform: tf, transformOrigin: org });
  const headNod = 2.6 * Math.sin(t * 3.1) * prog(t, 0.6, 0.3);
  const layers = [
    { y: [515, 810] as const, tf: `scale(${1 + 0.1 * pulse(t, 0.85, 0.45)}) rotate(${2.2 * Math.sin(t * 38) * pulse(t, 0.85, 0.5)}deg)`, org: "50% 50%" },
    { y: [795, 979] as const, tf: `translateY(${-10 * pulse(t, 1.5, 0.45) - 6 * pulse(t, 4.33, 0.4)}px) rotate(${2.4 * Math.sin(t * 4.6) * prog(t, 1.6, 0.4)}deg)`, org: "50% 50%" },
    { y: [330, 530] as const, tf: `scale(${1 + 0.05 * pulse(t, 0.14) + 0.05 * pulse(t, 0.5)})`, org: "50% 50%" },
    { y: [0, 345] as const, tf: `translateY(${-16 * pulse(t, 0.14, 0.45) - 8 * pulse(t, 1.58, 0.5)}px) rotate(${headNod}deg)`, org: "50% 100%" },
  ];
  const shine = (t0: number) => prog(t, t0, 0.7);
  const sh = [1.15, 3.4].map(shine).find((v) => v > 0 && v < 1);
  return (
    <>
      <Burst t={t} t0={0.12} cx={cx} cy={cy - 60} n={20} d={400} seed={5} /><Ring t={t} t0={0.15} cx={cx} cy={cy} r={420} />
      <Burst t={t} t0={0.85} cx={cx} cy={cy + 190} n={14} d={320} life={0.8} seed={7} /><Burst t={t} t0={1.5} cx={cx} cy={cy + 410} n={12} d={260} life={0.8} seed={13} />
      <div style={{ position: "absolute", left: cx - Wd / 2, top: cy - Hd / 2 + fl, width: Wd, height: Hd, transform: `rotate(${rot}deg) scale(${sc})`, transformOrigin: "50% 55%", filter: "drop-shadow(0 22px 26px rgba(25,34,109,0.22))" }}>
        {layers.map((L, i) => <div key={i} style={T(L.y[0], L.y[1], L.tf, L.org)}><img src={staticFile("beto/logo_hook.png")} style={{ width: "100%", height: "100%", display: "block" }} /></div>)}
        {sh !== undefined && <div style={{ position: "absolute", inset: 0, WebkitMaskImage: `url(${staticFile("beto/logo_hook.png")})`, WebkitMaskSize: "100% 100%", maskImage: `url(${staticFile("beto/logo_hook.png")})`, maskSize: "100% 100%", backgroundImage: "linear-gradient(105deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.75) 50%, rgba(255,255,255,0) 60%)", backgroundSize: "300% 100%", backgroundPosition: `${100 - sh * 100}% 0` }} />}
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - exit }}><EpBadge num={num} sc={elastic(prog(t, 1.6, 0.6), 1.7, 0.5) * (1 - exit * 0.2)} rot={(1 - eo(prog(t, 1.6, 0.6))) * 8} /></div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} opacity={1 - exit}>
        {[[110, 520, 30, "#ffd21f"], [985, 600, 24, RED], [100, 1330, 24, NAVY], [975, 1290, 32, "#ffd21f"], [820, 430, 20, RED]].map(([x, y, r, c], i) => <Spark key={i} x={x as number} y={(y as number) + 10 * Math.sin(t * 4 + i)} r={(r as number) * elastic(prog(t, 0.5 + i * 0.12, 0.5), 1.2, 0.5) * (0.8 + 0.25 * Math.sin(t * 5 + i))} c={c as string} o={0.95} />)}
      </svg>
    </>
  );
};

// carton final : Like et partage
const LikeShare: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  if (t < t0 || t > t1) return null;
  const out = prog(t, t1 - 0.2, 0.2); const hp = elastic(prog(t, t0 + 0.35, 0.6), 1.4, 0.5), sp = elastic(prog(t, t0 + 0.7, 0.6), 1.4, 0.5);
  const beat = 1 + 0.08 * Math.abs(Math.sin((t - t0) * 5));
  return (
    <>
      <MorphPill t={t} t0={t0} t1={t1} y={700} text="Like et partage" size={78} color={RED} w={820} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} opacity={1 - out}>
        <g transform={`translate(340 930) scale(${hp * beat})`}><circle r={112} fill="#fff" stroke={NAVY} strokeWidth={9} /><path d="M0 52 C-86 -8 -62 -80 0 -38 C62 -80 86 -8 0 52Z" fill={RED} stroke={NAVY} strokeWidth={8} strokeLinejoin="round" /></g>
        <g transform={`translate(740 930) scale(${sp})`}><circle r={112} fill="#fff" stroke={NAVY} strokeWidth={9} />
          <path d="M-38 6 L36 -34 M-38 6 L36 46" stroke={NAVY} strokeWidth={9} strokeLinecap="round" />
          {[[-42, 6], [38, -36], [38, 48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={22} fill={i === 0 ? RED : NAVY} stroke={NAVY} strokeWidth={6} />)}</g>
      </svg>
      <Burst t={t} t0={t0 + 0.35} cx={340} cy={930} n={12} d={220} life={0.9} seed={31} /><Burst t={t} t0={t0 + 0.7} cx={740} cy={930} n={12} d={220} life={0.9} seed={37} />
    </>
  );
};

const betoState = (t: number, f: number, ep: number): BetoState => {
  const E = EPS[ep]; let l = "down", r = "down", wiggle = false, v = "closed", talking = false;
  const cs = closeStart(ep);
  if (t < T0 - 0.05) {
    l = "open"; r = "open";
    v = VIS_MAP[VIS_PART1[Math.min(f, VIS_PART1.length - 1)] ?? "c"] || "closed"; talking = true;
  } else if (t < cs) {
    const lt = t - T0; const fi = f - Math.round(T0 * FPS); v = VIS_MAP[E.vis[Math.max(0, Math.min(fi, E.vis.length - 1))] ?? "c"] || "closed"; talking = true;
    if (ep === 4) {
      [l, r] = lt < 4.4 ? ["open", "down"] : lt < 5.9 ? ["up", "down"] : lt < 7.3 ? ["open", "down"] : lt < 8.8 ? ["up", "down"] : lt < 10.85 ? ["open", "down"] : ["fist", "fist"];
    } else {
    const si = E.chunks.findIndex(([a, b]) => lt >= a - 0.05 && lt <= b); if (si >= 0) { const k = Math.max(0, Math.floor((lt - E.chunks[si][0]) / 0.9)) + si * 2; [l, r] = POSES[k % POSES.length]; }
    }
  } else { l = "up"; r = "wave"; wiggle = true; }
  return { t, l, r, v, raise: 0, walking: false, wiggle, talking };
};

export const BetoSerie: React.FC<{ ep: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 }> = ({ ep }) => {
  const f = useCurrentFrame(); const t = f / FPS; const svg = useRig(); const pose = betoPose(t, ep); const s = betoState(t, f, ep);
  const W = 900 * pose.s; const H = (W * 740) / 1310; const feetOff = ((654 + 40) / 740) * H;
  const cs = closeStart(ep), ce = closeEnd(ep); const G = (x: number) => T0 + x;
  const bob = t > 0.8 && t < ce ? 5 * Math.exp(-((t / BEAT) % 1) * 6) : 0;
  const logoA = interpolate(f, [0, 12, Math.round(ce * FPS) - 8, Math.round(ce * FPS)], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <FontLoader>
      <AbsoluteFill style={{ background: ep >= 5 ? "#ffffff" : "linear-gradient(180deg,#ffffff 0%,#f1f3f9 100%)", overflow: "hidden" }}>
        {ep < 5 && <Particles t={t} />}
        {t < T0 && <Stripes t={t} t0={-0.5} k={1} />}
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><ellipse cx={pose.x} cy={pose.fy + 12} rx={230 * pose.s} ry={24 * pose.s} fill={NAVY} opacity={((ep >= 6) ? 0 : 0.12) * prog(t, BETO_IN + 0.5, 0.3)} /></svg>
        {svg && (ep >= 6) && t >= BETO_IN && t < ce && (() => {
          const e = elastic(prog(t, BETO_IN, 0.6), 1.5, 0.5); const cut = (ep === 8 ? [G(3.87), G(7.7), G(12.0)] : ep === 7 ? [G(3.7), G(6.43), G(10.43), G(13.39)] : [G(4.4), G(8.8)]).map((c) => pulse(t, c, 0.4)).reduce((a, b) => a + b, 0);
          const sc = e * (1 + 0.06 * cut) * (1 - prog(t, cs - 0.25, 0.25)); const R = 185, BW = 640, BH = (BW * 740) / 1310;
          return (
            <div style={{ position: "absolute", zIndex: 5, left: 830 - R, top: 1500 - R, width: 2 * R, height: 2 * R, transform: `scale(${sc})`, borderRadius: "50%", overflow: "hidden", background: "#eef0fa", border: `10px solid ${NAVY}`, boxShadow: "0 14px 30px rgba(25,34,109,0.25)" }}>
              <div style={{ position: "absolute", left: R - BW / 2 - 10, top: R - BH * 0.46 - 10 + 18 }}><Beto svg={svg} s={s} width={BW} /></div>
            </div>
          );
        })()}
        {(ep >= 6) && t >= BETO_IN + 0.3 && t < cs - 0.25 && (
          <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, zIndex: 6 }}>
            <g transform="translate(690 1365)"><rect x={-4} y={-22} width={104} height={44} rx={22} fill={RED} /><circle cx={24} cy={0} r={9} fill="#fff" opacity={Math.sin(t * 6) > 0 ? 1 : 0.25} /><text x={68} y={8} fontSize={24} fontWeight={800} textAnchor="middle" fill="#fff" fontFamily="Arial">REC</text></g>
          </svg>
        )}
        {svg && !(ep >= 6) && t >= BETO_IN - 0.02 && (
          <div style={{ position: "absolute", inset: 0 }}>
            <div style={{ position: "absolute", left: pose.x - W / 2, top: pose.fy - feetOff - bob - (t >= cs ? 10 * Math.sin(t * 5) : 0), transformOrigin: `${W / 2}px ${feetOff}px`, transform: `scale(${pose.sx}, ${pose.sy})` }}>
              <Beto svg={svg} s={s} width={W} />
            </div>
          </div>
        )}

        {/* ── hook + part1 : identiques dans les 3 vidéos ── */}
        <LogoHook t={t} num={({ 1: 1, 2: 2, 3: 3, 4: 4, 5: 4, 6: 4, 7: 5, 8: 6 } as Record<number, number>)[ep]} />

        {/* ── corps de la vidéo ── */}
        {ep === 1 && (<>
          <KT t={t} t0={G(0.1)} t1={G(2.6)} y={360} text="بالـ dalle alvéolée" size={92} mode="pop" color={NAVY} />
          <KT t={t} t0={G(2.8)} t1={G(4.5)} y={360} text="فضاءات كبيرة" size={100} mode="stretch" color={RED} />
          <KT t={t} t0={G(4.55)} t1={G(6.38)} y={360} text="حرية في التقسيم" size={92} mode="slide" color={NAVY} />
          <KT t={t} t0={G(6.4)} t1={G(7.4)} y={360} text="كيما تحب إنت" size={92} mode="pop" color={RED} />
          <KT t={t} t0={G(7.45)} t1={G(8.45)} y={360} text="إبدا من الـ plan" size={92} mode="drop" color={NAVY} />
          <KT t={t} t0={G(8.45)} t1={cs - 0.05} y={360} text="مع الـ bureau d'études" size={80} mode="pop" color={BLUE} />
          <CraneScene t={t} t0={G(0.1)} t1={G(2.6)} />
          <OpenScene t={t} t0={G(2.8)} t1={G(4.5)} />
          <PartScene t={t} t0={G(4.55)} t1={G(7.4)} />
          <PlanScene t={t} t0={G(7.45)} t1={cs - 0.05} />
          {t > G(1.65) && t < G(2.3) && <Burst t={t} t0={G(1.65)} cx={540} cy={1010} n={14} d={240} life={0.7} seed={3} />}
        </>)}
        {ep === 2 && (<>
          <KT t={t} t0={G(0.1)} t1={G(3.6)} y={360} text="piscine بالـ BAB" size={96} mode="pop" color={NAVY} />
          <KT t={t} t0={G(3.65)} t1={G(5.0)} y={360} text="بلا coffrage لوح" size={92} mode="drop" color={RED} />
          <KT t={t} t0={G(5.0)} t1={G(7.1)} y={360} text="سلعة ويد عاملة أقل" size={84} mode="stretch" color={NAVY} />
          <KT t={t} t0={G(7.2)} t1={G(8.35)} y={360} text="على النظيف" size={100} mode="pop" color={BLUE} />
          <KT t={t} t0={G(8.4)} t1={G(9.5)} y={360} text="في وقت قصير" size={96} mode="slide" color={RED} />
          <KT t={t} t0={G(9.55)} t1={G(12.25)} y={360} text="étanchéité مخدومة بالقدا" size={80} mode="pop" color={NAVY} />
          <KT t={t} t0={G(12.3)} t1={cs - 0.05} y={360} text="+ دراسة ingénieur" size={90} mode="drop" color={RED} />
          <PoolScene t={t} t0={G(0.1)} t1={G(3.6)} />
          <PlankScene t={t} t0={G(3.65)} t1={G(5.0)} />
          {t > G(4.55) && t < G(5.3) && <Burst t={t} t0={G(4.55)} cx={540} cy={920} n={16} d={260} life={0.8} seed={12} />}
          {t >= G(5.0) && t < G(7.35) && (<>
            <StatCard t={t} t0={G(5.1)} x={290} y={700} w={400} h={230} color={NAVY} head="سلعة" value="أقل" icon="form" mode="pop" />
            <StatCard t={t} t0={G(5.8)} x={790} y={700} w={400} h={230} color={RED} head="يد عاملة" value="أقل" icon="man" mode="drop" />
          </>)}
          <CalScene t={t} t0={G(7.2)} t1={G(9.5)} days={20} />
          <WaterScene t={t} t0={G(9.55)} t1={G(12.25)} />
          <EngScene t={t} t0={G(12.3)} t1={cs - 0.05} />
        </>)}
        {ep === 3 && (<>
          <KT t={t} t0={G(0.1)} t1={G(3.4)} y={360} text="برشة مشاريع ؟" size={104} mode="pop" color={NAVY} />
          <KT t={t} t0={G(3.55)} t1={G(4.65)} y={360} text="مقاس ما يركبش" size={100} mode="drop" color={RED} />
          <KT t={t} t0={G(4.7)} t1={G(6.7)} y={360} text="dalle alvéolée" size={100} mode="pop" color={NAVY} />
          <KT t={t} t0={G(6.8)} t1={G(8.7)} y={360} text="أيام خدمة أقل" size={96} mode="stretch" color={BLUE} />
          <KT t={t} t0={G(8.75)} t1={G(10.8)} y={360} text="خدمة منظمة" size={100} mode="slide" color={NAVY} />
          <KT t={t} t0={G(10.85)} t1={cs - 0.05} y={360} text="تسليم قبل الوقت ممكن" size={84} mode="pop" color={RED} />
          <SitesScene t={t} t0={G(0.1)} t1={G(3.4)} />
          <TruckScene t={t} t0={G(3.55)} t1={G(4.65)} />
          <CraneScene t={t} t0={G(4.7)} t1={G(6.7)} />
          <CalScene t={t} t0={G(6.8)} t1={G(8.7)} days={12} strike />
          <GanttScene t={t} t0={G(8.75)} t1={G(10.8)} />
          <EarlyScene t={t} t0={G(10.85)} t1={cs - 0.05} />
          {t > G(6.35) && t < G(7.0) && <Burst t={t} t0={G(6.35)} cx={540} cy={1010} n={14} d={240} life={0.7} seed={3} />}
        </>)}

        {ep === 4 && (<>
          <StickScene t={t} T0={T0} />
          {t > G(10.9) && t < cs + 0.2 && (() => { const p = elastic(prog(t, G(10.95), 0.5), 1.6, 0.5); return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><g transform={`translate(840 1290) scale(${p}) rotate(-8)`}><circle r={70} fill="#fff" stroke={NAVY} strokeWidth={7} /><path d="M-22 6 H-4 L12 -30 Q26 -34 26 -18 L20 0 H34 Q46 2 42 14 L38 40 Q36 48 28 48 H-22 Z M-40 6 H-24 V48 H-40 Z" fill={RED} stroke={NAVY} strokeWidth={5} strokeLinejoin="round" /></g></svg>; })()}
        </>)}

        {(ep === 5 || ep === 6) && (() => {
          const clips = [["p1.mp4", 0, 4.4, 4 / 4.4], ["p2.mp4", 4.4, 8.8, 4 / 4.4], ["p3.mp4", 8.8, 12.121, 3 / 3.321]] as const;
          const cardIn = elastic(prog(t, T0 + 0.1, 0.6), 1.2, 0.5), cardOut = 1 - prog(t, cs - 0.25, 0.25);
          return (
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: cardIn * cardOut, overflow: "hidden", background: "#fff" }}>
              {clips.map(([f_, a, b, rate]) => (
                <Sequence key={f_} from={Math.round(G(a) * FPS)} durationInFrames={Math.round((b - a) * FPS) + 2}>
                  <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
                    <OffthreadVideo src={staticFile("beto/" + f_)} muted playbackRate={rate} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
                  </div>
                </Sequence>
              ))}
            </div>
          );
        })()}

        {ep === 8 && (() => {
          const c8 = [["e6_a.mp4", 0, 3.87, 3 / 3.87, 0], ["e6_a.mp4", 3.87, 7.7, 3 / 3.83, 0], ["e6_b.mp4", 7.7, 12.0, 6 / 4.3, 0], ["e6_c_rev.mp4", 12.0, 15.6, 3 / 3.6, 0]] as const;
          return (
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: prog(t, G(0), 0.3) * (1 - prog(t, cs - 0.3, 0.25)), overflow: "hidden", background: "#fff" }}>
              {c8.map(([f_, a, b, rate], i) => { const zoom = i === 1 ? 1 + 0.12 * prog(t, G(a), b - a) : 1; return <Sequence key={i} from={Math.round(G(a) * FPS)} durationInFrames={Math.round((b - a) * FPS) + 2}><div style={{ position: "absolute", inset: 0, overflow: "hidden" }}><OffthreadVideo src={staticFile("beto/" + f_)} muted playbackRate={rate} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${zoom})`, transformOrigin: "50% 50%" }} /></div></Sequence>; })}
              {t > G(14.1) && (() => { const q = prog(t, G(14.1), 0.5); const sc = elastic(q, 1.8, 0.5); return (
                <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
                  <g transform={`translate(540 900) scale(${sc * 1.3})`}>
                    <circle r={150} fill="#22a65a" opacity={0.15} /><circle r={112} fill="#22a65a" stroke="#fff" strokeWidth={10} />
                    <path d="M-50 4 L-14 42 L52 -38" stroke="#fff" strokeWidth={24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </svg>); })()}
            </div>
          );
        })()}
        {ep === 7 && (() => {
          const cl7 = [["e5_probleme.mp4", 0, 6.3, 6 / 6.3], ["e5_usine.mp4", 6.3, 8.3, 3 / 2], ["e5_camion.mp4", 8.3, 10.4, 3 / 2.1], ["e5_mesure.mp4", 10.4, 13.35, 3 / 2.95], ["e5_poser.mp4", 13.35, 17.0, 4 / 3.65]] as const;
          const A = (lt0: number) => t - G(lt0);
          const al = A(0.7), on = al > 0 && al < 2.4; const pop = elastic(prog(al, 0, 0.45), 1.7, 0.5) * (1 - prog(al, 2.1, 0.3)); const fl = 0.75 + 0.25 * Math.sin(al * 14);
          return (
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: prog(t, G(0), 0.3) * (1 - prog(t, cs - 0.3, 0.25)), overflow: "hidden", background: "#fff" }}>
              {cl7.map(([f_, a, b, rate]) => <Sequence key={f_} from={Math.round(G(a) * FPS)} durationInFrames={Math.round((b - a) * FPS) + 2}><div style={{ position: "absolute", inset: 0, overflow: "hidden" }}><OffthreadVideo src={staticFile("beto/" + f_)} muted playbackRate={rate} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} /></div></Sequence>)}
              {on && (
                <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
                  <g transform={`translate(540 880) scale(${pop * 1.35})`} opacity={fl}>
                    <circle r={190} fill="#E52D35" opacity={0.12} />
                    <path d="M0 -130 L132 100 H-132 Z" fill="#fff" stroke="#E52D35" strokeWidth={16} strokeLinejoin="round" />
                    <path d="M0 -50 V28" stroke="#E52D35" strokeWidth={22} strokeLinecap="round" /><circle cy={66} r={13} fill="#E52D35" />
                  </g>
                </svg>
              )}
            </div>
          );
        })()}

        {/* ── carton final : Like et partage ── */}
        <LikeShare t={t} t0={cs} t1={ce - 0.1} />
        <Logo a={logoA} />
        <Sequence from={Math.round(ce * FPS)} durationInFrames={150}><OutroW /></Sequence>
      </AbsoluteFill>
    </FontLoader>
  );
};
const OutroW: React.FC = () => { const f = useCurrentFrame(); return <div style={{ position: "absolute", inset: 0, background: "#fff" }}><div style={{ position: "absolute", inset: 0, opacity: Math.min(1, f / 10) }}><Outro t={f / FPS} /></div></div>; };
export const BetoS1: React.FC = () => <BetoSerie ep={1} />;
export const BetoS2: React.FC = () => <BetoSerie ep={2} />;
export const BetoS3: React.FC = () => <BetoSerie ep={3} />;
export const BetoS8: React.FC = () => <BetoSerie ep={8} />;
export const BetoS7: React.FC = () => <BetoSerie ep={7} />;
export const BetoS6: React.FC = () => <BetoSerie ep={6} />;
export const BetoS5: React.FC = () => <BetoSerie ep={5} />;
export const BetoS4: React.FC = () => <BetoSerie ep={4} />;
