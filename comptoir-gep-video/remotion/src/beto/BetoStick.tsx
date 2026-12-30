import React from "react";
import { NAVY, RED, cl, eo, ei, elastic, prog, Burst } from "./BetoV5";

// Épisode 4 : sécurité chantier avec un stickman (EPI : casque, bottes, gilet). Temps locaux = secondes de la voix.
const ST = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
const YEL = "#ffd21f", GREEN = "#22a65a", GROUND = 1190, S = 1.7;
const arm = (sx: number, sy: number, hx: number, hy: number, bend: number) => {
  const mx = (sx + hx) / 2, my = (sy + hy) / 2, dx = hx - sx, dy = hy - sy, L = Math.hypot(dx, dy) || 1;
  return `M${sx} ${sy} Q${mx + (-dy / L) * bend} ${my + (dx / L) * bend} ${hx} ${hy}`;
};

type Pose = "work" | "idle" | "cheer";
const Stick: React.FC<{ x: number; lt: number; pose: Pose; helmet: number; boots: number; vest: number; face?: "smile" | "wow" }> = ({ x, lt, pose, helmet, boots, vest, face = "smile" }) => {
  // épaules (0,-250), hanches (0,-150), pieds (±42,0)
  const sh = [0, -250], bob = pose === "idle" ? 4 * Math.sin(lt * 5) : 0;
  let L = [-70, -150], R = [70, -150], blockP = -1;
  if (pose === "work") {
    const c = (lt % 0.9) / 0.9; blockP = c;
    const reach = c < 0.55 ? eo(c / 0.55) : 1 - eo((c - 0.55) / 0.45);
    R = [60 - 190 * reach, -140 - 100 * reach]; L = [-45 - 150 * reach, -150 - 80 * reach];
    if (lt > 2.15 && lt < 3.1) { const w = Math.sin((lt - 2.15) * 18) * 14; R = [44 + w, -318]; L = [-70, -150]; blockP = -1; }
  }
  if (pose === "cheer") { const w = 14 * Math.sin(lt * 10); L = [-90 - w, -340]; R = [90 + w, -340]; }
  if (pose === "idle") { L = [-72, -165 - 6 * Math.sin(lt * 4)]; R = [72, -165 + 6 * Math.sin(lt * 4)]; }
  const hp = eo(cl(helmet)), hy = -(1 - hp) * 330, bp = cl(boots), vp = cl(vest);
  const bs = elastic(bp, 1.5, 0.45), vs = elastic(vp, 1.4, 0.5);
  return (
    <g transform={`translate(${x} ${GROUND + bob}) scale(${S}) `}>
      <ellipse cx={0} cy={6} rx={92} ry={9} fill={NAVY} opacity={0.12} />
      {/* jambes */}
      <path d="M0 -150 L-42 -8 M0 -150 L42 -8" stroke={NAVY} strokeWidth={9} fill="none" {...ST} />
      {/* bottes lourdes */}
      {bp > 0 && [-1, 1].map((k) => (
        <g key={k} transform={`translate(${42 * k} -6) scale(${bs}) `} opacity={Math.min(1, bp * 4)}>
          <path d={`M${-16} -34 H${16} V-4 H${k > 0 ? 34 : 14} Q${k > 0 ? 40 : 18} 12 ${k > 0 ? 28 : 8} 12 H${k > 0 ? -16 : -34} Q${k > 0 ? -22 : -40} 12 ${k > 0 ? -22 : -40} -4 Z`} fill="#3b4478" stroke={NAVY} strokeWidth={6} {...ST} transform={k > 0 ? "" : "scale(-1 1)"} />
          <rect x={-18} y={4} width={36} height={9} rx={4} fill={NAVY} transform={k > 0 ? "translate(8 0)" : "translate(-8 0)"} />
        </g>
      ))}
      {bp === 0 && [-42, 42].map((px) => <circle key={px} cx={px} cy={-6} r={8} fill={NAVY} />)}
      {/* torse */}
      <path d="M0 -150 L0 -250" stroke={NAVY} strokeWidth={9} {...ST} />
      {vp > 0 && (
        <g transform={`translate(0 -200) scale(${vs}) translate(0 200)`} opacity={Math.min(1, vp * 4)}>
          <path d="M-40 -256 L-34 -138 H34 L40 -256 L16 -256 L0 -226 L-16 -256 Z" fill={YEL} stroke={NAVY} strokeWidth={5} {...ST} />
          <path d="M-36 -196 H36 M-34 -166 H34" stroke="#fff" strokeWidth={9} />
          <path d="M-36 -196 H36 M-34 -166 H34" stroke="#e8d27a" strokeWidth={1.5} />
        </g>
      )}
      {/* bras */}
      <path d={arm(sh[0], sh[1] + 8, L[0], L[1], 18)} stroke={NAVY} strokeWidth={9} fill="none" {...ST} />
      <path d={arm(sh[0], sh[1] + 8, R[0], R[1], -18)} stroke={NAVY} strokeWidth={9} fill="none" {...ST} />
      {blockP >= 0 && (() => { const reach = blockP < 0.55 ? eo(blockP / 0.55) : 1 - eo((blockP - 0.55) / 0.45); return <g transform={`translate(${R[0] - 36} ${R[1] - 40})`}><rect width={72} height={36} rx={4} fill="#fff" stroke={NAVY} strokeWidth={5} opacity={blockP < 0.55 ? 1 : 0} /></g>; })()}
      {/* tête */}
      <circle cx={0} cy={-300} r={44} fill="#fff" stroke={NAVY} strokeWidth={9} />
      {face === "smile" ? <><circle cx={-15} cy={-306} r={5} fill={NAVY} /><circle cx={15} cy={-306} r={5} fill={NAVY} /><path d="M-18 -286 Q0 -268 18 -286" stroke={NAVY} strokeWidth={6} fill="none" {...ST} /></> :
        <><circle cx={-15} cy={-306} r={6} fill={NAVY} /><circle cx={15} cy={-306} r={6} fill={NAVY} /><ellipse cx={0} cy={-282} rx={9} ry={11} fill={RED} stroke={NAVY} strokeWidth={4} /></>}
      {/* casque rouge qui tombe */}
      {helmet > 0 && (
        <g transform={`translate(0 ${hy})`} opacity={Math.min(1, helmet * 6)}>
          <path d="M-52 -318 Q-52 -372 0 -372 Q52 -372 52 -318 Z" fill={RED} stroke={NAVY} strokeWidth={7} {...ST} />
          <rect x={-62} y={-322} width={124} height={14} rx={7} fill={RED} stroke={NAVY} strokeWidth={6} />
          <path d="M0 -370 V-324" stroke={NAVY} strokeWidth={5} opacity={0.5} {...ST} />
        </g>
      )}
    </g>
  );
};

const Mark: React.FC<{ t: number; t0: number; x: number; y: number }> = ({ t, t0, x, y }) => {
  const p = prog(t, t0, 0.45); if (p <= 0) return null; const out = 1 - prog(t, t0 + 1.4, 0.3);
  const s = elastic(p, 1.6, 0.5);
  return <g transform={`translate(${x} ${y}) scale(${s})`} opacity={out}><circle r={44} fill="#fff" stroke={NAVY} strokeWidth={6} /><circle r={36} fill={GREEN} /><path d="M-18 2 L-5 16 L20 -14" stroke="#fff" strokeWidth={9} fill="none" {...ST} /></g>;
};

export const StickScene: React.FC<{ t: number; T0: number }> = ({ t, T0 }) => {
  const lt = t - T0; if (lt < 0 || lt > 13) return null;
  const X1 = 400, X2 = 760;
  const p1 = elastic(prog(lt, 0.1, 0.6), 1.3, 0.5);
  const p2 = elastic(prog(lt, 8.85, 0.6), 1.3, 0.5);
  const w1 = lt < 4.4 ? "work" : lt < 10.9 ? "idle" : "cheer";
  const hel = prog(lt, 4.5, 0.55), boo = prog(lt, 5.95, 0.35), ves = prog(lt, 7.35, 0.4);
  const hel2 = prog(lt, 9.7, 0.55);
  const blocks = lt < 4.4 ? Math.min(6, Math.floor((lt - 0.1) / 0.9 + 0.55)) : 6;
  const out = 1 - prog(lt, 11.9, 0.3);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} opacity={out}>
      <path d={`M60 ${GROUND + 8} H1020`} stroke={NAVY} strokeWidth={8} {...ST} />
      {/* mur en construction (blocs) */}
      <g>{Array.from({ length: Math.max(0, blocks) + 0 }, (_, i) => { const row = Math.floor(i / 2), col = i % 2; return <rect key={i} x={70 + col * 84 + (row % 2) * 40} y={GROUND - 40 - row * 40} width={80} height={38} rx={5} fill="#fff" stroke={NAVY} strokeWidth={5} />; })}</g>
      <g transform={`translate(0 ${GROUND}) scale(${p1}) translate(0 ${-GROUND})`} style={{ transformOrigin: `${X1}px ${GROUND}px` }}>
        <Stick x={X1} lt={lt} pose={w1} helmet={hel} boots={boo} vest={ves} face={lt > 3.0 && lt < 4.45 ? "wow" : "smile"} />
      </g>
      {/* sueur + alerte avant l'équipement */}
      {lt > 1.1 && lt < 4.5 && [0, 1, 2].map((i) => { const c = ((lt * 1.3 + i / 3) % 1); return <ellipse key={i} cx={X1 + (i - 1) * 48} cy={GROUND - 450 * S / 1.7 * 0.95 + c * 90} rx={7} ry={11} fill="#8fb1ff" opacity={(1 - c) * 0.9 * prog(lt, 1.1, 0.3)} />; })}
      {lt > 3.15 && lt < 4.5 && <g transform={`translate(${X1 + 150} ${GROUND - 560}) scale(${elastic(prog(lt, 3.15, 0.4), 1.6, 0.5)})`}><path d="M0 -50 L48 36 H-48 Z" fill={YEL} stroke={NAVY} strokeWidth={7} {...ST} /><path d="M0 -20 V10" stroke={NAVY} strokeWidth={8} {...ST} /><circle cy={24} r={5} fill={NAVY} /></g>}
      <Mark t={lt} t0={4.95} x={X1 + 150} y={GROUND - 560} />
      <Mark t={lt} t0={6.3} x={X1 + 120} y={GROUND - 40} />
      <Mark t={lt} t0={7.75} x={X1 + 160} y={GROUND - 330} />
      {p2 > 0 && <g transform={`translate(0 ${GROUND}) scale(${p2}) translate(0 ${-GROUND})`} style={{ transformOrigin: `${X2}px ${GROUND}px` }}><Stick x={X2} lt={lt} pose={lt > 10.9 ? "cheer" : "idle"} helmet={hel2} boots={0} vest={0} /></g>}
      <Mark t={lt} t0={10.2} x={X2 + 150} y={GROUND - 560} />
      <Burst t={t} t0={T0 + 4.5} cx={X1} cy={GROUND - 520} n={12} d={200} life={0.7} seed={21} />
      <Burst t={t} t0={T0 + 9.7} cx={X2} cy={GROUND - 520} n={12} d={200} life={0.7} seed={22} />
      <Burst t={t} t0={T0 + 10.9} cx={540} cy={GROUND - 650} n={16} d={300} life={0.9} seed={23} />
    </svg>
  );
};
