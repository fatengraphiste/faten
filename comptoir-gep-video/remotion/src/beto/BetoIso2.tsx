import React from "react";
import { NAVY, RED, cl, eo, elastic, prog, Burst } from "./BetoV5";
import { mk, Box, Tile, Dim, Sc, Cross, Warn, Factory, Truck, P3 } from "./BetoIso";
import { Man } from "./BetoMason";

// Épisode 5 (v2) : poutrelles + entrevous, maçon stickman, plan de pose, appui 5 cm.
const ST = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
const GRN = "#22a65a", WR = "#E52D35";
const back = (p: number, s = 1.7) => { const q = cl(p) - 1; return 1 + (s + 1) * q * q * q + s * q * q; };
const WZ = 1.5;

export const PouT: React.FC<{ P: P3; K: number; x: number; y: number; z: number; len: number; hot?: boolean }> = ({ P, K, x, y, z, len, hot }) => {
  const stub = (xx: number, d: number) => [0.15, 0.35, 0.55].map((o) => { const a = P(xx, y + o, z + 0.09), b = P(xx + d, y + o, z + 0.09); return <path key={xx + "_" + o} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={NAVY} strokeWidth={3.5} {...ST} />; });
  return (
    <g>
      {stub(x, -0.3)}{stub(x + len, 0.3)}
      <Box P={P} K={K} x={x} y={y} z={z} dx={len} dy={0.7} dz={0.18} sw={4} top={hot ? "#fff1f1" : "#fff"} l={hot ? "#f6d4d4" : undefined} r={hot ? "#e9aaaa" : undefined} />
      <Box P={P} K={K} x={x} y={y + 0.2} z={z + 0.18} dx={len} dy={0.3} dz={0.3} sw={4} top={hot ? "#fff1f1" : "#fff"} l={hot ? "#f6d4d4" : undefined} r={hot ? "#e9aaaa" : undefined} />
    </g>
  );
};
export const EntB: React.FC<{ P: P3; K: number; x: number; y: number; z: number; dx: number; dy: number; dz: number }> = ({ P, K, x, y, z, dx, dy, dz }) => (
  <g>
    <Box P={P} K={K} x={x} y={y} z={z} dx={dx} dy={dy} dz={dz} sw={3.5} top="#eceff7" l="#dfe3f0" r="#c4cade" />
    {[0, 1, 2].map((i) => { const a = dx * (0.1 + i * 0.3), w = dx * 0.22; const q = [P(x + a, y + dy, z + dz * 0.2), P(x + a + w, y + dy, z + dz * 0.2), P(x + a + w, y + dy, z + dz * 0.8), P(x + a, y + dy, z + dz * 0.8)]; return <polygon key={i} points={q.map((p) => p.join(",")).join(" ")} fill="#fff" stroke={NAVY} strokeWidth={2.6} />; })}
  </g>
);

const Hat: React.FC = () => <defs><pattern id="hat2" width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V18" stroke={NAVY} strokeWidth={3} opacity={0.35} /></pattern></defs>;

// plan de pose dessiné (vue de dessus), s'anime en se traçant
export const PlanDraw: React.FC<{ p: number; x: number; y: number; s?: number }> = ({ p, x, y, s = 1 }) => {
  if (p <= 0) return null; const dr = (a: number, b: number) => cl((p - a) / (b - a));
  const dash = (a: number, b: number) => ({ pathLength: 1, strokeDasharray: "1 1.02", strokeDashoffset: 1 - dr(a, b) } as const);
  const bs = [150, 250, 350, 450];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={cl(p * 6)}>
      <Hat />
      <rect width={900} height={600} rx={20} fill="#fff" stroke={NAVY} strokeWidth={7} />
      <rect x={24} y={22} width={290} height={52} rx={12} fill={NAVY} /><text x={44} y={59} fontSize={30} fontWeight={900} fill="#fff" fontFamily="Arial, sans-serif">PLAN DE POSE</text>
      {[60, 770].map((wx, i) => <rect key={wx} x={wx} y={100} width={70} height={420} fill="url(#hat2)" stroke={NAVY} strokeWidth={5} opacity={cl(dr(0.0 + i * 0.05, 0.25) * 3)} />)}
      {bs.map((by, i) => <g key={by}>
        <rect x={95} y={by - 12} width={710} height={24} fill="#fff" stroke={NAVY} strokeWidth={4.5} {...dash(0.2 + i * 0.07, 0.5 + i * 0.07)} />
        <path d={`M95 ${by} H805`} stroke={NAVY} strokeWidth={2.5} opacity={0.6} {...dash(0.25 + i * 0.07, 0.55 + i * 0.07)} />
      </g>)}
      {[0, 1, 2].map((r) => Array.from({ length: 7 }, (_, c) => <rect key={r + "_" + c} x={140 + c * 88} y={bs[r] + 18} width={84} height={64} fill="#e9ecf5" stroke={NAVY} strokeWidth={3} opacity={cl(dr(0.55 + r * 0.06 + c * 0.012, 0.7 + r * 0.06 + c * 0.012) * 3)} />))}
      <g stroke={WR} strokeWidth={6} fill="none" {...ST}>
        <path d="M130 556 H770 M130 556 l18 -10 M130 556 l18 10 M770 556 l-18 -10 M770 556 l-18 10" {...dash(0.8, 1)} />
        <path d="M95 112 V138 M130 112 V138 M95 125 H130" opacity={cl(dr(0.85, 1) * 3)} />
        <path d="M805 112 V138 M770 112 V138 M770 125 H805" opacity={cl(dr(0.85, 1) * 3)} />
      </g>
      <text x={112} y={104} fontSize={30} fontWeight={900} textAnchor="middle" fill={WR} fontFamily="Arial, sans-serif" opacity={cl(dr(0.85, 1) * 3)}>5 cm</text>
      <text x={788} y={104} fontSize={30} fontWeight={900} textAnchor="middle" fill={WR} fontFamily="Arial, sans-serif" opacity={cl(dr(0.85, 1) * 3)}>5 cm</text>
    </g>
  );
};

// 1 · عينك ميزانك ؟ → poutrelle « stock » trop courte
export const StockScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 66, P = mk(570, 820, K); const drop = (1 - back(prog(lt, 0.2, 0.5), 1.4)) * 2.4; const gap = eo(prog(lt, 0.9, 0.5)); const xs = back(prog(lt, 1.5, 0.4), 1.8);
    const mx = P(-1.1, 1.6, 0); const hand = P(0.5, 2.85, WZ + 0.3 + drop);
    return (
      <g>
        <Tile P={P} x={-2.4} y={-1} w={9.2} d={8} />
        <Box P={P} K={K} x={0} y={0} z={0} dx={0.5} dy={6.2} dz={WZ} sw={5} /><Box P={P} K={K} x={5.5} y={0} z={0} dx={0.5} dy={6.2} dz={WZ} sw={5} />
        <PouT P={P} K={K} x={0.2} y={2.6} z={WZ + drop} len={4.2} />
        <Man fx={mx[0]} fy={mx[1]} L={[hand[0] - 12, hand[1] + 8]} R={[hand[0] + 10, hand[1] + 2]} face={lt < 1.4 ? "think" : "calm"} />
        <g transform={`translate(${P(2.4, 2.8, 3)[0]} ${P(2.4, 2.8, 3)[1] - 40}) scale(${back(prog(lt, 0.4, 0.4), 1.5)})`}><circle r={52} fill="#fff" stroke={NAVY} strokeWidth={6} /><path d="M-30 0 Q0 -26 30 0 Q0 26 -30 0Z" fill="#fff" stroke={NAVY} strokeWidth={5} {...ST} /><circle r={10} fill={RED} stroke={NAVY} strokeWidth={4} /></g>
        <Dim a={P(4.4, 2.85, WZ + 0.5)} b={P(5.5, 2.85, WZ + 0.5)} p={gap} />
        <Cross x={P(4.95, 2.85, WZ + 0.5)[0] + 20} y={P(4.95, 2.85, WZ + 0.5)[1] - 90} s={xs} />
        <Burst t={lt} t0={1.5} cx={P(4.95, 2.85, WZ + 0.5)[0] + 20} cy={P(4.95, 2.85, WZ + 0.5)[1] - 90} n={10} d={120} life={0.6} seed={51} />
      </g>
    );
  }}</Sc>
);

// 2 · plan de pose + risque : appui < 5 cm → toute la dalle tombe
export const PlanRiskScene2: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const planO = (1 - prog(lt, 1.05, 0.25)); const elO = prog(lt, 1.15, 0.3);
    const fall = Math.pow(prog(lt, 1.9, 0.7), 2); const shake = lt > 1.5 && lt < 1.95 ? Math.sin(lt * 70) * 3 : 0;
    const ov = 12, wx = 400, wy = 1000;
    return (
      <g>
        <g opacity={planO}><PlanDraw p={prog(lt, 0.0, 0.95)} x={90} y={560} s={1} /></g>
        <g opacity={elO}>
          <Hat />
          <rect x={120} y={wy} width={wx - 120 + 20} height={330} fill="url(#hat2)" stroke={NAVY} strokeWidth={6} />
          <rect x={120} y={wy - 8} width={wx - 120 + 20} height={10} fill={NAVY} />
          <g transform={`translate(${shake - fall * 90} ${fall * 520}) rotate(${fall * 38} ${wx} ${wy})`}>
            <path d={`M${wx + 20 - ov - 40} ${wy - 22} h-24 M${wx + 20 - ov - 40} ${wy - 34} h-24`} stroke={NAVY} strokeWidth={4} {...ST} />
            <rect x={wx + 20 - ov} y={wy - 28} width={640 - ov} height={28} fill="#fff" stroke={NAVY} strokeWidth={5} />
            <rect x={wx + 20 - ov} y={wy - 64} width={640 - ov} height={36} fill="#fff" stroke={NAVY} strokeWidth={5} />
            <rect x={wx + 20 - ov} y={wy - 130} width={640 - ov} height={66} fill="#eceff7" stroke={NAVY} strokeWidth={5} />
            {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={wx + 40 + i * 120} y={wy - 120} width={34} height={46} fill="#fff" stroke={NAVY} strokeWidth={3.5} /><rect x={wx + 84 + i * 120} y={wy - 120} width={34} height={46} fill="#fff" stroke={NAVY} strokeWidth={3.5} /></g>)}
          </g>
          <g opacity={1 - cl(fall * 3)}>
            <path d={`M${wx + 20 - ov} ${wy + 40} V${wy + 70} M${wx + 20} ${wy + 40} V${wy + 70} M${wx + 20 - ov} ${wy + 55} H${wx + 20}`} stroke={WR} strokeWidth={6} fill="none" {...ST} />
            <g transform={`translate(${wx + 60} ${wy + 90}) scale(${back(prog(lt, 1.35, 0.4), 1.6)})`}><rect x={-76} y={-30} width={152} height={54} rx={14} fill="#fff" stroke={WR} strokeWidth={6} /><text y={9} fontSize={40} fontWeight={900} textAnchor="middle" fill={WR} fontFamily="Arial, sans-serif">&lt; 5 cm</text></g>
          </g>
          {lt > 1.5 && Math.sin(lt * 18) > -0.3 && <g transform={`translate(${wx + 330} ${wy - 290}) scale(${back(prog(lt, 1.5, 0.35), 1.7) * 1.5})`}><path d="M0 -50 L56 40 H-56 Z" fill="#fff" stroke={WR} strokeWidth={7} {...ST} /><path d="M0 -18 V10" stroke={WR} strokeWidth={10} {...ST} /><circle cy={26} r={6} fill={WR} /></g>}
          <Burst t={lt} t0={2.0} cx={wx + 60} cy={wy + 230} n={14} d={190} life={0.8} seed={52} />
        </g>
      </g>
    );
  }}</Sc>
);

// 3 · اطلب من المعمل : poutrelles taillées en usine → camion
export const FactoryScene2: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 62, P = mk(470, 700, K); const tr = eo(prog(lt, 2.4, 0.9)); const out = eo(prog(lt, 1.0, 1.1));
    return (
      <g>
        <Tile P={P} x={-1} y={-1} w={11} d={6.5} />
        <Factory P={P} K={K} x={0} y={0.5} lt={lt} />
        {[0, 1, 2].map((i) => lt > 0.3 + i * 0.2 && lt < 2.5 && <g key={i} opacity={cl((lt - 0.3 - i * 0.2) * 4)}><PouT P={P} K={K} x={4.4 + out * 0.5} y={0.5 + i * 0.7} z={0.02} len={3.2} /></g>)}
        <g opacity={cl(tr * 2)}><Truck P={P} K={K} x={6.1 + (1 - tr) * 4} />{lt > 2.7 && [0, 1, 2].map((i) => <PouT key={i} P={P} K={K} x={6.15 + (1 - tr) * 4} y={0.2 + i * 0.5} z={0.65} len={3.0} />)}</g>
      </g>
    );
  }}</Sc>
);

// 4 · كل معمل عندو قياساتو
export const SizesScene2: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 52, A = mk(420, 660, K), B = mk(520, 1010, K); const pa = back(prog(lt, 0.15, 0.6), 1.2), pb = back(prog(lt, 1.2, 0.6), 1.2);
    return (
      <g>
        <g transform={`translate(0 ${(1 - pa) * 60})`} opacity={cl(pa)}><Tile P={A} x={-1} y={-1} w={11} d={5.5} /><Factory P={A} K={K} x={0} y={0.2} lt={lt} />
          <PouT P={A} K={K} x={4.6} y={1.2} z={0.02} len={3.2} /><EntB P={A} K={K} x={4.7} y={2.2} z={0.02} dx={0.9} dy={1.0} dz={0.4} /><Dim a={A(4.6, 1.9, 0.4)} b={A(7.8, 1.9, 0.4)} p={eo(prog(lt, 0.7, 0.4))} /></g>
        <g transform={`translate(0 ${(1 - pb) * 60})`} opacity={cl(pb)}><Tile P={B} x={-1} y={-1} w={11} d={5.5} /><Factory P={B} K={K} x={0} y={0.2} lt={lt} />
          <PouT P={B} K={K} x={4.6} y={1.2} z={0.02} len={4.6} /><EntB P={B} K={K} x={4.7} y={2.2} z={0.02} dx={0.9} dy={1.5} dz={0.5} /><Dim a={B(4.6, 1.9, 0.4)} b={B(9.2, 1.9, 0.4)} p={eo(prog(lt, 1.7, 0.4))} /></g>
      </g>
    );
  }}</Sc>
);

// 5 · pose propre selon le plan : maçon stickman, poutrelles, entrevous, appui 5 cm ✔
export const PoseScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 68, P = mk(570, 1000, K); const PY = [1.0, 2.6, 4.2]; const pT = [0.1, 0.55, 1.0]; const eT = [1.55, 1.95];
    const lastP = pT.findIndex((a) => lt < a + 0.45); const idx = lastP < 0 ? 2 : lastP;
    const q = lastP < 0 ? 1 : cl((lt - pT[idx]) / 0.45); const hp = P(0.2, PY[idx] + 0.7, WZ + 0.3 + (1 - back(q, 1.4)) * 2);
    const mx = P(-1.1, 1.6, 0); const done = lt > 2.35;
    return (
      <g>
        <Tile P={P} x={-2.4} y={-1} w={9.2} d={8} />
        <Box P={P} K={K} x={0} y={0} z={0} dx={0.5} dy={6.2} dz={WZ} sw={5} /><Box P={P} K={K} x={5.5} y={0} z={0} dx={0.5} dy={6.2} dz={WZ} sw={5} />
        {PY.map((y, i) => lt >= pT[i] && <PouT key={i} P={P} K={K} x={0.1 + 0.4} y={y} z={WZ + (1 - back(cl((lt - pT[i]) / 0.45), 1.4)) * 2} len={4.9} />)}
        {[0, 1].map((r) => lt >= eT[r] && Array.from({ length: 5 }, (_, c) => <EntB key={r + "_" + c} P={P} K={K} x={0.6 + c * 0.95 + (1 - eo(prog(lt, eT[r] + c * 0.05, 0.4))) * 2} y={PY[r] + 0.7} z={WZ + 0.18} dx={0.9} dy={PY[r + 1] - PY[r] - 0.7} dz={0.3} />))}
        <Man fx={mx[0]} fy={mx[1]} L={lt < 1.5 ? [hp[0] - 14, hp[1] + 10] : [mx[0] - 36, mx[1] - 72]} R={lt < 1.5 ? [hp[0] + 12, hp[1] + 2] : [mx[0] + 40, mx[1] - 180 + 8 * Math.sin(lt * 8)]} face={done ? "happy" : "calm"} />
        <g transform="translate(650 470)"><PlanDraw p={1} x={0} y={0} s={0.45} /></g>
        {done && <g transform={`translate(${P(0.5, 3, WZ + 0.9)[0] - 120} ${P(0.5, 3, WZ + 0.9)[1] - 90}) scale(${back(prog(lt, 2.35, 0.4), 1.7)})`}><rect x={-84} y={-34} width={168} height={58} rx={14} fill="#fff" stroke={GRN} strokeWidth={6} /><text y={10} fontSize={42} fontWeight={900} textAnchor="middle" fill={GRN} fontFamily="Arial, sans-serif">5 cm</text><g transform="translate(112 -6)"><circle r={30} fill={GRN} stroke="#fff" strokeWidth={4} /><path d="M-12 1 L-3 11 L14 -10" stroke="#fff" strokeWidth={7} fill="none" {...ST} /></g></g>}
      </g>
    );
  }}</Sc>
);
