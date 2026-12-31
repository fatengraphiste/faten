import React from "react";
import { NAVY, RED, cl, eo, ei, elastic, prog, Burst } from "./BetoV5";

// Épisode 5 : illustrations techniques isométriques en line art (navy + rouge), même univers que les clips p1-p3.
const U = 0.866, ST = { strokeLinecap: "round", strokeLinejoin: "round" } as const;
export type P3 = (x: number, y: number, z: number) => [number, number];
export const mk = (ox: number, oy: number, K: number): P3 => (x, y, z) => [ox + (x - y) * U * K, oy + (x + y) * 0.5 * K - z * K];
const pts = (a: [number, number][]) => a.map((p) => p.join(",")).join(" ");
const LF = "#e9ecf5", RF = "#cfd5e6", TF = "#ffffff";

export const Box: React.FC<{ P: P3; K: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; top?: string; l?: string; r?: string; holes?: number; sw?: number; stroke?: string }> = ({ P, K, x, y, z, dx, dy, dz, top = TF, l = LF, r = RF, holes = 0, sw = 4, stroke = NAVY }) => (
  <g stroke={stroke} strokeWidth={sw} {...ST}>
    <polygon points={pts([P(x, y, z + dz), P(x + dx, y, z + dz), P(x + dx, y + dy, z + dz), P(x, y + dy, z + dz)])} fill={top} />
    <polygon points={pts([P(x, y + dy, z), P(x + dx, y + dy, z), P(x + dx, y + dy, z + dz), P(x, y + dy, z + dz)])} fill={l} />
    <polygon points={pts([P(x + dx, y, z), P(x + dx, y + dy, z), P(x + dx, y + dy, z + dz), P(x + dx, y, z + dz)])} fill={r} />
    {Array.from({ length: holes }, (_, i) => { const c = P(x + dx, y + ((i + 0.5) / holes) * dy, z + dz * 0.5); const rho = Math.min(dy / holes, dz) * 0.3; return <g key={i} transform={`matrix(${-U * K} ${0.5 * K} 0 ${-K} ${c[0]} ${c[1]})`}><circle r={rho} fill="#fff" stroke={NAVY} strokeWidth={sw * 0.8} vectorEffect="non-scaling-stroke" /></g>; })}
  </g>
);
export const Tile: React.FC<{ P: P3; x: number; y: number; w: number; d: number }> = ({ P, x, y, w, d }) => (
  <g stroke={NAVY} strokeWidth={4} {...ST}>
    <polygon points={pts([P(x, y, 0), P(x + w, y, 0), P(x + w, y + d, 0), P(x, y + d, 0)])} fill="#f7f8fc" />
    <polygon points={pts([P(x, y + d, 0), P(x + w, y + d, 0), P(x + w, y + d, -0.25), P(x, y + d, -0.25)])} fill={LF} />
    <polygon points={pts([P(x + w, y, 0), P(x + w, y + d, 0), P(x + w, y + d, -0.25), P(x + w, y, -0.25)])} fill={RF} />
  </g>
);
export const Sc: React.FC<{ t: number; t0: number; t1: number; children: (lt: number) => React.ReactNode }> = ({ t, t0, t1, children }) => {
  if (t < t0 || t > t1 + 0.25) return null;
  const a = eo(prog(t, t0, 0.3)), o = 1 - prog(t, t1, 0.25);
  return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} opacity={a * o}><g transform={`translate(540 860) scale(${0.94 + 0.06 * a}) translate(-540 -860)`}>{children(t - t0)}</g></svg>;
};
export const Check: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => <g transform={`translate(${x} ${y}) scale(${s})`}><circle r={34} fill="#fff" stroke={NAVY} strokeWidth={5} /><path d="M-15 2 L-4 14 L17 -12" stroke={RED} strokeWidth={9} fill="none" {...ST} /></g>;
export const Cross: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => <g transform={`translate(${x} ${y}) scale(${s})`}><circle r={40} fill="#fff" stroke={NAVY} strokeWidth={5} /><path d="M-18 -18 L18 18 M18 -18 L-18 18" stroke={RED} strokeWidth={11} {...ST} /></g>;
export const Warn: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 -54 L58 42 H-58 Z" fill="#fff" stroke={NAVY} strokeWidth={6} {...ST} /><path d="M0 -20 V10" stroke={RED} strokeWidth={10} {...ST} /><circle cy={28} r={6} fill={RED} /></g>;
export const Dim: React.FC<{ a: [number, number]; b: [number, number]; p: number; c?: string }> = ({ a, b, p, c = RED }) => { const x2 = a[0] + (b[0] - a[0]) * p, y2 = a[1] + (b[1] - a[1]) * p; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const hd = (px: number, py: number, s: number) => `M${px + s * 18 * Math.cos(ang + 0.45)} ${py + s * 18 * Math.sin(ang + 0.45)} L${px} ${py} L${px + s * 18 * Math.cos(ang - 0.45)} ${py + s * 18 * Math.sin(ang - 0.45)}`; return <g stroke={c} strokeWidth={6} fill="none" {...ST}><path d={`M${a[0]} ${a[1]} L${x2} ${y2}`} /><path d={hd(a[0], a[1], 1)} />{p > 0.95 && <path d={hd(x2, y2, -1)} />}</g>; };
export const Plan: React.FC<{ x: number; y: number; s: number; rot?: number }> = ({ x, y, s, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}><rect x={-90} y={-70} width={180} height={140} rx={12} fill={NAVY} />{[-40, -10, 20, 50].map((yy) => <path key={yy} d={`M-70 ${yy} H70`} stroke="#fff" strokeWidth={2} opacity={0.35} />)}{[-45, 0, 45].map((xx) => <rect key={xx} x={xx - 17} y={-45} width={34} height={90} fill="none" stroke="#fff" strokeWidth={3.5} />)}</g>
);
export const Truck: React.FC<{ P: P3; K: number; x: number; load?: boolean; lt?: number }> = ({ P, K, x, load, lt = 0 }) => (
  <g>
    <Box P={P} K={K} x={x} y={0} z={0.4} dx={3.2} dy={1.6} dz={0.25} />
    <Box P={P} K={K} x={x + 3.3} y={0} z={0.4} dx={1.0} dy={1.6} dz={1.0} r={RF} top="#fff" />
    {load && <Box P={P} K={K} x={x + 0.1} y={0.15} z={0.65} dx={3.0} dy={1.3} dz={0.4} holes={7} />}
    {[x + 0.7, x + 3.6].map((wx) => { const c = P(wx, 1.6, 0.4); return <g key={wx} transform={`matrix(${U * K} ${0.5 * K} 0 ${-K} ${c[0]} ${c[1]})`}><circle r={0.38} fill="#fff" stroke={NAVY} strokeWidth={4} vectorEffect="non-scaling-stroke" /><circle r={0.14} fill={NAVY} /></g>; })}
  </g>
);
export const Factory: React.FC<{ P: P3; K: number; x: number; y: number; lt: number }> = ({ P, K, x, y }) => (
  <g>
    <Box P={P} K={K} x={x} y={y} z={0} dx={4} dy={3} dz={1.7} />
    {[0, 1, 2].map((i) => <Box key={i} P={P} K={K} x={x + 0.2 + i * 1.25} y={y + 0.2} z={1.7} dx={1.0} dy={2.6} dz={0.45} top="#fff" />)}
    <Box P={P} K={K} x={x + 3.2} y={y + 0.2} z={1.7} dx={0.5} dy={0.5} dz={1.5} />
    <Box P={P} K={K} x={x + 4} y={y + 0.9} z={0} dx={0.01} dy={1.2} dz={1.1} top="#fff" r="#2a3380" />
    {[0.3, 1.0, 1.7].map((yy) => { const c = P(x, y + 3 - 0.05, 0.9); return <rect key={yy} x={c[0] + yy * 0 + (yy - 1) * 60 - 18} y={c[1] - 10} width={36} height={34} fill="#fff" stroke={NAVY} strokeWidth={4} />; })}
  </g>
);

// 1 · عينك ميزانك ؟ → ما تنجمش تطبقها على dalle حاضرة
export const MeasureScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 70, P = mk(440, 800, K); const pEye = elastic(prog(lt, 0.1, 0.5), 1.5, 0.5), dim = eo(prog(lt, 0.4, 0.6)), xs = elastic(prog(lt, 1.35, 0.4), 1.7, 0.5);
    return (
      <g>
        <Tile P={P} x={-1} y={-1} w={8.5} d={5} />
        {[0, 1, 2].map((i) => <Box key={i} P={P} K={K} x={0.5} y={0.4} z={i * 0.5} dx={5.4} dy={1.9} dz={0.5} holes={7} />)}
        <g opacity={dim}><Dim a={P(0.5, 2.5, 1.6)} b={P(5.9, 2.5, 1.6)} p={dim} /></g>
        <g transform={`translate(${P(3.3, 2.5, 1.6)[0]} ${P(3.3, 2.5, 1.6)[1] - 120}) scale(${pEye})`}><circle r={70} fill="#fff" stroke={NAVY} strokeWidth={6} /><path d="M-40 0 Q0 -34 40 0 Q0 34 -40 0Z" fill="#fff" stroke={NAVY} strokeWidth={6} {...ST} /><circle r={13} fill={RED} stroke={NAVY} strokeWidth={4} /></g>
        <text x={P(3.3, 2.5, 1.6)[0] + 150} y={P(3.3, 2.5, 1.6)[1] - 110} fontSize={92} fontWeight={900} fill={RED} opacity={prog(lt, 0.5, 0.3)}>?</text>
        <Cross x={P(3.2, 1.35, 1.6)[0] + 60} y={P(3.2, 1.35, 1.6)[1] - 120} s={xs} />
        <Burst t={lt} t0={1.35} cx={P(3.2, 1.35, 1.6)[0] + 60} cy={P(3.2, 1.35, 1.6)[1] - 120} n={10} d={130} life={0.6} seed={41} />
      </g>
    );
  }}</Sc>
);

// 2 · فما خطر كبير كان ما تبّعش الـ plan de pose
export const PoseRiskScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 74, P = mk(500, 700, K); const drop = (a: number) => (1 - eo(prog(lt, a, 0.55))) * 3.2;
    const sh = prog(lt, 1.35, 0.7) > 0 ? Math.sin(lt * 36) * 6 * (1 - prog(lt, 1.7, 0.5)) : 0;
    return (
      <g>
        <Tile P={P} x={-1} y={-1} w={8} d={8} />
        <Box P={P} K={K} x={0} y={0} z={0} dx={0.5} dy={6.2} dz={1.4} /><Box P={P} K={K} x={5.6} y={0} z={0} dx={0.5} dy={6.2} dz={1.4} />
        <Box P={P} K={K} x={0.3} y={0.15} z={1.4 + drop(0.1)} dx={5.5} dy={1.8} dz={0.5} holes={7} />
        <Box P={P} K={K} x={0.3} y={2.05} z={1.4 + drop(0.55)} dx={5.5} dy={1.8} dz={0.5} holes={7} />
        <g transform={`translate(${sh} 0)`}><Box P={P} K={K} x={1.5} y={3.95} z={1.4 + drop(1.0)} dx={5.5} dy={1.8} dz={0.5} holes={7} l="#f9d9d9" r="#eab4b4" top="#fff2f2" /></g>
        <Warn x={P(6.2, 4.8, 3.2)[0] + 60} y={P(6.2, 4.8, 3.2)[1] - 40} s={elastic(prog(lt, 1.6, 0.5), 1.6, 0.5)} />
        <Plan x={170} y={560} s={0.9 * elastic(prog(lt, 0.0, 0.5), 1.3, 0.5)} rot={-6} />
        <Check x={P(0.5, 1, 2.3)[0] - 90} y={P(0.5, 1, 2.3)[1]} s={elastic(prog(lt, 0.75, 0.4), 1.6, 0.5)} />
        <Check x={P(0.5, 3, 2.3)[0] - 90} y={P(0.5, 3, 2.3)[1]} s={elastic(prog(lt, 1.2, 0.4), 1.6, 0.5)} />
      </g>
    );
  }}</Sc>
);

// 3 · اطلب من المعمل اللي تشري منو السلعة
export const FactoryScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 62, P = mk(400, 700, K); const fly = eo(prog(lt, 0.1, 0.9)); const slabX = 4.3 + eo(prog(lt, 1.5, 1.0)) * 2.2; const tr = eo(prog(lt, 2.6, 0.8));
    return (
      <g>
        <Tile P={P} x={-1} y={-1} w={11} d={6.5} />
        <Factory P={P} K={K} x={0} y={0.5} lt={lt} />
        <Plan x={170 + 120 * fly} y={470 + 90 * fly} s={0.7 * (1 - 0.15 * fly)} rot={-8 * (1 - fly)} />
        <Check x={P(2, 3.2, 2.6)[0] + 10} y={P(2, 3.2, 2.6)[1] - 10} s={elastic(prog(lt, 1.0, 0.4), 1.6, 0.5)} />
        {lt > 1.5 && lt < 3.0 && <Box P={P} K={K} x={slabX} y={1.4} z={0.35} dx={3.0} dy={1.2} dz={0.4} holes={7} />}
        <g opacity={cl(tr * 2)}><Truck P={P} K={K} x={6.3 + (1 - tr) * 4} load={lt > 3.0} lt={lt} /></g>
      </g>
    );
  }}</Sc>
);

// 4 · كل معمل عندو قياساتو
export const SizesScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 52, A = mk(360, 660, K), B = mk(470, 1010, K); const pa = elastic(prog(lt, 0.15, 0.6), 1.3, 0.5), pb = elastic(prog(lt, 1.2, 0.6), 1.3, 0.5);
    return (
      <g>
        <g transform={`translate(0 ${(1 - pa) * 60})`} opacity={cl(pa)}><Tile P={A} x={-1} y={-1} w={11} d={5.5} /><Factory P={A} K={K} x={0} y={0.2} lt={lt} />
          <Box P={A} K={K} x={5} y={1.3} z={0.25} dx={3.6} dy={1.0} dz={0.4} holes={7} /><Dim a={A(5, 2.55, 0.5)} b={A(5, 1.35, 0.5)} p={eo(prog(lt, 0.7, 0.4))} /></g>
        <g transform={`translate(0 ${(1 - pb) * 60})`} opacity={cl(pb)}><Tile P={B} x={-1} y={-1} w={11} d={5.5} /><Factory P={B} K={K} x={0} y={0.2} lt={lt} />
          <Box P={B} K={K} x={5} y={0.7} z={0.25} dx={3.6} dy={1.9} dz={0.4} holes={7} /><Dim a={B(5, 2.8, 0.5)} b={B(5, 0.75, 0.5)} p={eo(prog(lt, 1.7, 0.4))} /></g>
      </g>
    );
  }}</Sc>
);

// 5 · هكا تجيك dalla صحيحة وتركيبها منظّم
export const NeatScene: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => (
  <Sc t={t} t0={t0} t1={t1}>{(lt) => {
    const K = 72, P = mk(570, 760, K); const drop = (a: number) => (1 - eo(prog(lt, a, 0.5))) * 2.2;
    return (
      <g>
        <Tile P={P} x={-1} y={-1} w={8} d={9.6} />
        <Box P={P} K={K} x={0} y={0} z={0} dx={0.5} dy={8} dz={1.4} /><Box P={P} K={K} x={5.6} y={0} z={0} dx={0.5} dy={8} dz={1.4} />
        {[0, 1, 2, 3].map((i) => <Box key={i} P={P} K={K} x={0.3} y={0.1 + i * 1.95} z={1.4 + drop(0.1 + i * 0.5)} dx={5.5} dy={1.8} dz={0.5} holes={7} />)}
        {[0, 1, 2, 3].map((i) => { const c = P(0.3, 1 + i * 1.95, 2.3); const s = elastic(prog(lt, 0.65 + i * 0.5, 0.4), 1.6, 0.5); return <g key={i} transform={`translate(${c[0] - 80} ${c[1]}) scale(${s})`}><circle r={30} fill="#fff" stroke={NAVY} strokeWidth={5} /><text y={11} fontSize={34} fontWeight={900} textAnchor="middle" fill={RED}>{i + 1}</text></g>; })}
        <Check x={P(5.8, 7, 3)[0] + 80} y={P(5.8, 7, 3)[1] - 30} s={elastic(prog(lt, 2.4, 0.5), 1.7, 0.5)} />
        <Burst t={lt} t0={2.4} cx={P(5.8, 7, 3)[0] + 80} cy={P(5.8, 7, 3)[1] - 30} n={12} d={150} life={0.7} seed={43} />
      </g>
    );
  }}</Sc>
);
