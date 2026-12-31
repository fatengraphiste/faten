import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FontLoader } from "../fonts";
import { Beto, BetoState, useRig } from "./Beto";
import { FPS, NAVY, RED, cl, eo, ei, eio, elastic, prog, Burst } from "./BetoV5";
import { mk, Box, Tile } from "./BetoIso";

// Clip « poutrelles & entrevous » (11 s) : schéma isométrique plat, maçon stickman, Béto en bas à droite.
const K = 68, P = mk(500, 880, K), ST = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
const WR = "#E52D35", GRN = "#22a65a";
const WALL_Z = 1.5, PY = [1.0, 2.6, 4.2], PD = 0.45;
const back = (p: number, s = 1.7) => { const q = cl(p) - 1; return 1 + (s + 1) * q * q * q + s * q * q; };   // back.out

export const Man: React.FC<{ fx: number; fy: number; L: [number, number]; R: [number, number]; face: "calm" | "think" | "happy"; lean?: number }> = ({ fx, fy, L, R, face, lean = 0 }) => {
  const sm = 0.75, loc = (h: [number, number]): [number, number] => [(h[0] - fx) / sm, (h[1] - fy) / sm];
  const l = loc(L), r = loc(R); const sh: [number, number] = [0, -250];
  const arm = (h: [number, number], bend: number) => { const mx = (sh[0] + h[0]) / 2, my = (sh[1] + h[1]) / 2, dx = h[0], dy = h[1] - sh[1], d = Math.hypot(dx, dy) || 1; return `M0 -242 Q${mx + (-dy / d) * bend} ${my + (dx / d) * bend} ${h[0]} ${h[1]}`; };
  return (
    <g transform={`translate(${fx} ${fy}) scale(${sm}) rotate(${lean} 0 -150)`} stroke={NAVY} strokeWidth={13} fill="none" {...ST}>
      <ellipse cx={0} cy={6} rx={90} ry={10} fill={NAVY} opacity={0.1} stroke="none" />
      <path d="M0 -150 L-44 -4 M0 -150 L44 -4 M0 -150 L0 -250" />
      <path d={arm(l, 22)} /><path d={arm(r, -22)} />
      <circle cx={0} cy={-300} r={46} fill="#fff" />
      <circle cx={-16} cy={-305} r={5.5} fill={NAVY} stroke="none" /><circle cx={16} cy={-305} r={5.5} fill={NAVY} stroke="none" />
      {face === "happy" ? <path d="M-20 -284 Q0 -262 20 -284" strokeWidth={9} /> : face === "think" ? <path d="M-14 -280 H14" strokeWidth={9} /> : <path d="M-16 -282 Q0 -272 16 -282" strokeWidth={9} />}
      <path d="M-54 -318 Q-54 -376 0 -376 Q54 -376 54 -318 Z" fill={WR} /><rect x={-64} y={-324} width={128} height={15} rx={7} fill={WR} />
    </g>
  );
};

export const Bracket: React.FC<{ x: number; y: number; w: number; p: number; label: string; color: string; fs?: number }> = ({ x, y, w, p, label, color, fs = 40 }) => {
  const s = back(p, 1.6); if (p <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M${-w / 2} 16 V0 H${w / 2} V16`} stroke={color} strokeWidth={6} fill="none" {...ST} />
      <rect x={-72} y={-62} width={144} height={46} rx={12} fill="#fff" stroke={color} strokeWidth={5} />
      <text y={-28} fontSize={fs} fontWeight={900} textAnchor="middle" fill={color} fontFamily="Arial, sans-serif">{label}</text>
    </g>
  );
};

const Walls: React.FC<{ g: number }> = ({ g }) => (
  <g transform={`translate(0 ${(1 - eo(g)) * 40})`} opacity={cl(g * 3)}>
    <Tile P={P} x={-2.4} y={-1} w={9.2} d={8} />
    <Box P={P} K={K} x={0} y={0} z={0} dx={0.5} dy={6.2} dz={WALL_Z} sw={5} /><Box P={P} K={K} x={5.5} y={0} z={0} dx={0.5} dy={6.2} dz={WALL_Z} sw={5} />
  </g>
);
const Pou: React.FC<{ y: number; xs: number; xe: number; lift?: number; sx?: number; hot?: boolean }> = ({ y, xs, xe, lift = 0, sx = 0, hot }) => (
  <g transform={`translate(${sx} 0)`}><Box P={P} K={K} x={xs} y={y} z={WALL_Z + lift} dx={xe - xs} dy={PD} dz={0.32} sw={5} l={hot ? "#f6d4d4" : undefined} r={hot ? "#e9aaaa" : undefined} top={hot ? "#fff1f1" : "#fff"} /></g>
);
const Ent: React.FC<{ y0: number; y1: number; off: number }> = ({ y0, y1, off }) => (
  <g opacity={cl(1 - off / 2.5 + 0.2)}>
    <Box P={P} K={K} x={0.6 + off} y={y0 + 0.07} z={WALL_Z} dx={4.8} dy={y1 - y0 - 0.14} dz={0.32} sw={4.5} top="#e9ecf5" l="#dfe3f0" r="#c4cade" />
    {[0.3, 0.55, 0.8].map((k) => { const a = P(0.6 + off + 0.15, y0 + 0.07 + (y1 - y0 - 0.14) * k, WALL_Z + 0.32), b = P(5.25 + off, y0 + 0.07 + (y1 - y0 - 0.14) * k, WALL_Z + 0.32); return <path key={k} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={NAVY} strokeWidth={2.5} opacity={0.4} />; })}
  </g>
);
const PlanCard: React.FC<{ p: number }> = ({ p }) => {
  if (p <= 0) return null; const e = back(p, 1.3);
  const draw = (a: number, b: number) => cl((p - a) / (b - a));
  return (
    <g transform={`translate(90 430) scale(${e} ${Math.min(1, e)})`} opacity={cl(p * 4)}>
      <rect width={400} height={290} rx={14} fill={NAVY} />
      {[0, 1, 2].map((i) => <path key={i} d={`M40 ${70 + i * 70} H360`} pathLength={1} strokeDasharray="1 1.02" strokeDashoffset={1 - draw(0.2 + i * 0.12, 0.55 + i * 0.1)} stroke="#fff" strokeWidth={5} />)}
      <path d="M40 40 V250 M360 40 V250" pathLength={1} strokeDasharray="1 1.02" strokeDashoffset={1 - draw(0.1, 0.5)} stroke="#fff" strokeWidth={9} />
      <path d="M60 270 H340 M60 270 l16 -9 M60 270 l16 9 M340 270 l-16 -9 M340 270 l-16 9" pathLength={1} strokeDasharray="1 1.02" strokeDashoffset={1 - draw(0.5, 0.85)} stroke={WR} strokeWidth={5} fill="none" {...ST} />
      <path d="M200 30 V60 M188 48 L200 62 L212 48" pathLength={1} strokeDasharray="1 1.02" strokeDashoffset={1 - draw(0.6, 0.95)} stroke={WR} strokeWidth={5} fill="none" {...ST} />
    </g>
  );
};

export const BetoMason: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS, svg = useRig();
  const phaseB = t >= 5.35;
  // caméra : zoom sur l'appui du mur (joint) puis retour
  const J = P(0.45, 2.6 + PD, WALL_Z + 0.32);
  const zA = 1 + 1.7 * (eo(prog(t, 2.2, 0.5)) - eo(prog(t, 4.6, 0.55)));
  const zB = 1 + 1.7 * (eo(prog(t, 9.0, 0.5)));
  const z = phaseB ? zB : zA;
  const cam = `translate(540 1080) scale(${z}) translate(${-J[0]} ${-J[1]})`;
  const mx = P(-1.1, 1.6, 0);   // pieds du maçon
  // ── scène A : appui trop court
  const drop = 1 - back(prog(t, 1.5, 0.45), 1.5), shakeA = t > 2.8 && t < 4.4 ? Math.sin(t * 40) * 2.2 : 0;
  const poU = P(0.44, 2.6, WALL_Z + 0.32 + drop * 1.6);
  const armsA = (): { L: [number, number]; R: [number, number] } => (t < 1.0 ? { L: [mx[0] - 32, mx[1] - 70], R: [mx[0] + 24, mx[1] - 158] } : { L: [poU[0] - 14, poU[1] + 12], R: [poU[0] + 12, poU[1] + 4] });
  // ── scène B : plan de pose
  const pTimes = [6.3, 6.95, 7.6], ent = [8.05, 8.55];
  const lastP = pTimes.findIndex((a) => t < a + 0.5);
  const hand = (idx: number): [number, number] => { const q = cl(idx < 0 ? 1 : 1 - (1 - cl((t - pTimes[idx]) / 0.5))); const y = PY[idx < 0 ? 2 : idx]; const p0 = P(0.15, y + PD, WALL_Z + 0.32 + (1 - back(q, 1.5)) * 1.6); return [p0[0] - 10, p0[1] + 8]; };
  const armsB = (): { L: [number, number]; R: [number, number] } => { const h = hand(lastP); return t < 8.0 ? { L: [h[0] - 12, h[1] + 10], R: [h[0] + 14, h[1]] } : { L: [mx[0] - 36, mx[1] - 72], R: [mx[0] + 40, mx[1] - 180 + 8 * Math.sin(t * 8)] }; };
  const arms = phaseB ? armsB() : armsA();
  const face: "calm" | "think" | "happy" = phaseB ? (t > 8.8 ? "happy" : "calm") : t < 1.6 ? "think" : "calm";
  const wipe = prog(t, 4.95, 0.75); const wx = -900 + wipe * 2300;
  // ── Béto
  const shake = !phaseB && t > 2.9 && t < 4.5 ? 9 * Math.sin((t - 2.9) * 22) : 0;
  const idle = 5 * Math.abs(Math.sin(t * 4.2)), W = 900 * 0.72, H = (W * 740) / 1310, bx = 800, by = 1810;
  const bs: BetoState = { t, l: phaseB ? (t > 10.2 ? "fist" : "open") : t > 2.9 ? "open" : "down", r: phaseB ? (t > 10.2 ? "fist" : "down") : "down", v: phaseB ? "open" : "mid", raise: 0, walking: false, wiggle: false, talking: false };
  return (
    <FontLoader>
      <AbsoluteFill style={{ background: "#fff", overflow: "hidden" }}>
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <g transform={cam}>
            {!phaseB && (<>
              <Walls g={prog(t, 0, 0.4)} />
              <Pou y={2.6} xs={0.44} xe={5.85} lift={drop * 1.6} sx={shakeA} hot={t > 2.6} />
              <g opacity={prog(t, 0.2, 0.2) * (1 - prog(t, 1.4, 0.2))}><text x={mx[0] + 60} y={mx[1] - 210} fontSize={80} fontWeight={900} fill={NAVY} fontFamily="Arial">?</text></g>
              <Man fx={mx[0]} fy={mx[1]} L={arms.L} R={arms.R} face={face} lean={t < 1.0 ? 6 : 0} />
              <Bracket x={J[0] - 4} y={J[1] - 70} w={44} p={prog(t, 3.0, 0.35)} label="< 5 cm" color={WR} fs={36} />
              {t > 2.8 && t < 4.8 && Math.sin(t * 16) > -0.2 && <g transform={`translate(${J[0] + 90} ${J[1] - 130}) scale(${back(prog(t, 2.8, 0.4), 1.8)})`}><path d="M0 -44 L48 34 H-48 Z" fill="#fff" stroke={WR} strokeWidth={7} {...ST} /><path d="M0 -14 V10" stroke={WR} strokeWidth={9} {...ST} /><circle cy={24} r={5.5} fill={WR} /></g>}
            </>)}
            {phaseB && (<>
              <Walls g={1} />
              {PY.map((y, i) => <Pou key={i} y={y} xs={0.15} xe={5.85} lift={t < pTimes[i] ? 3 : (1 - back(prog(t, pTimes[i], 0.5), 1.5)) * 1.6} />)}
              {t >= ent[0] && <Ent y0={PY[0] + PD} y1={PY[1]} off={(1 - eo(prog(t, ent[0], 0.5))) * 2.5} />}
              {t >= ent[1] && <Ent y0={PY[1] + PD} y1={PY[2]} off={(1 - eo(prog(t, ent[1], 0.5))) * 2.5} />}
              <Man fx={mx[0]} fy={mx[1]} L={arms.L} R={arms.R} face={face} />
              <Bracket x={J[0] + 4} y={J[1] - 60} w={64} p={prog(t, 9.55, 0.4)} label="5 cm" color={GRN} fs={40} />
              {t > 9.7 && <g transform={`translate(${J[0] + 110} ${J[1] - 118}) scale(${back(prog(t, 9.7, 0.4), 1.8)})`}><circle r={30} fill={GRN} stroke="#fff" strokeWidth={4} /><path d="M-12 1 L-3 11 L14 -10" stroke="#fff" strokeWidth={7} fill="none" {...ST} /></g>}
            </>)}
          </g>
          {/* plan de pose (hors caméra) */}
          {phaseB && t < 9.2 && <PlanCard p={prog(t, 5.55, 0.9)} />}
          {/* wipe diagonal */}
          {wipe > 0 && wipe < 1 && <g transform={`translate(${wx} 960) rotate(-24)`}><rect x={-120} y={-1900} width={240} height={3800} fill={NAVY} /><rect x={120} y={-1900} width={34} height={3800} fill={WR} /><rect x={-154} y={-1900} width={16} height={3800} fill={NAVY} opacity={0.5} /></g>}
        </svg>
        {svg && (
          <div style={{ position: "absolute", left: bx - W / 2, top: by - ((654 + 40) / 740) * H - idle, transformOrigin: `${W / 2}px ${H}px`, transform: `rotate(${shake}deg)` }}>
            <Beto svg={svg} s={bs} width={W} />
          </div>
        )}
        {svg && <div />}
      </AbsoluteFill>
    </FontLoader>
  );
};
