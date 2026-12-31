import React from "react";
import { AbsoluteFill, Sequence, OffthreadVideo, Freeze, staticFile, useCurrentFrame } from "remotion";
import { FontLoader } from "./fonts";
import { FONT } from "./lib";
import { LOGO_PATHS } from "./logo";
import { HEADS } from "./ny_heads";
import { NAVY, RED, cl, eo, ei, elastic, prog, Burst, Spark } from "./beto/BetoV5";

// Vœux 2027 — 9:16, 30 fps, 20,5 s : 5 clips, compteur d'années, bulle WhatsApp, flou, outro.
const FPS = 30, CLIP = 3, T_OUT = 15, TOTAL = 25.0;
export const NY_FRAMES = Math.round(TOTAL * FPS);
const T_YEAR2 = 6.0, T_MSG = 13.3;

const YearCounter: React.FC<{ t: number }> = ({ t }) => {
  const show = elastic(prog(t, 0.25, 0.55), 1.5, 0.5) * (1 - prog(t, 14.5, 0.35));
  const roll = prog(t, T_YEAR2, 0.55); const re = roll < 1 ? eo(roll) : 1;      // 2025 → 2026 : défilement fluide
  const big = t >= T_MSG; const bp = prog(t, T_MSG, 0.5); const be = elastic(bp, 2.0, 0.45);
  const H = 170;
  const digit = (d: number, nxt: number, p: number, red: boolean) => (
    <div style={{ height: H, width: 100, overflow: "hidden", position: "relative" }}>
      <div style={{ position: "absolute", left: 0, top: -p * H, width: 100, textAlign: "center" }}>
        <div style={{ height: H, lineHeight: `${H}px` }}>{d}</div><div style={{ height: H, lineHeight: `${H}px` }}>{nxt}</div>
      </div>
    </div>
  );
  const shake = big && t < T_MSG + 0.5 ? Math.sin(t * 90) * 8 * (1 - bp) : 0;
  const sc = big ? 1 + 0.55 * be : 1;
  const last = big ? 7 : 5;
  return (
    <div style={{ position: "absolute", left: 0, top: 360, width: 1080, display: "flex", justifyContent: "center", opacity: cl(show * 3), transform: `translateX(${shake}px) scale(${show * sc})`, fontFamily: FONT, fontWeight: 900, fontSize: 150, color: big ? RED : NAVY, textShadow: big ? "0 0 40px rgba(219,64,65,0.55), 0 8px 0 rgba(255,255,255,0.9)" : "0 6px 0 rgba(255,255,255,0.9)", letterSpacing: 4 }}>
      {digit(2, 2, 0, false)}{digit(0, 0, 0, false)}{digit(2, 2, 0, false)}
      {big ? digit(7, 7, 0, true) : digit(5, 6, re, false)}
    </div>
  );
};

// badge au-dessus de la tête des visiteurs : ✕ (porte fermée) ; logo Comptoir GEP pour le dernier
const HeadBadge: React.FC<{ clip: string; lt: number; logo?: boolean }> = ({ clip, lt, logo }) => {
  const arr = HEADS[clip]; const fi = Math.max(0, Math.min(arr.length - 1, Math.round(lt * 24))); const h = arr[fi];
  if (!h || h[0] < 50) return null;
  const s = elastic(prog(lt, 0.55, 0.5), 1.8, 0.5); if (s <= 0.01) return null;
  const x = h[0] * 1.5, y = h[1] * 1.5 - 120 + 4 * Math.sin(lt * 6);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {logo ? (
          <g style={{ filter: "drop-shadow(0 8px 10px rgba(25,34,109,0.3))" }}>
            <rect x={-96} y={-40} width={192} height={80} rx={40} fill="#fff" stroke={NAVY} strokeWidth={6} /><path d="M-14 40 L0 58 L14 40Z" fill="#fff" stroke={NAVY} strokeWidth={6} strokeLinejoin="round" /><rect x={-20} y={34} width={40} height={10} fill="#fff" />
            <g transform={`translate(${-1013.44 * 0.15 / 2} ${-238.97 * 0.15 / 2}) scale(0.15)`}>{LOGO_PATHS.map((p, i) => (p.rect ? <rect key={i} x={p.rect[0]} y={p.rect[1]} width={p.rect[2]} height={p.rect[3]} fill={NAVY} /> : <path key={i} d={p.d} fill={p.c === "r" ? RED : NAVY} />))}</g>
          </g>
        ) : (
          <g style={{ filter: "drop-shadow(0 8px 10px rgba(25,34,109,0.3))" }}>
            <circle r={46} fill="#fff" stroke={RED} strokeWidth={8} /><path d="M-16 46 L0 66 L16 46Z" fill="#fff" stroke={RED} strokeWidth={8} strokeLinejoin="round" /><rect x={-22} y={38} width={44} height={12} fill="#fff" />
            <path d="M-20 -20 L20 20 M20 -20 L-20 20" stroke={RED} strokeWidth={13} strokeLinecap="round" />
          </g>
        )}
      </g>
    </svg>
  );
};

const Confetti: React.FC<{ t: number }> = ({ t }) => {
  const q = t; if (q < 0) return null;
  const cols = [RED, NAVY, "#ffd21f", "#25D366", "#fff"];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {Array.from({ length: 70 }, (_, i) => {
        const x0 = ((i * 137.5) % 1080), sp = 280 + ((i * 53) % 220), d = (i % 14) * 0.07; const p = q - d; if (p < 0) return null;
        const y = -60 + p * sp + 0.5 * 240 * p * p * 0.2, x = x0 + Math.sin(p * 3 + i) * 50;
        if (y > 2000) return null;
        return <rect key={i} x={x} y={y} width={16} height={26} fill={cols[i % 5]} transform={`rotate(${p * 280 + i * 37} ${x} ${y})`} opacity={0.95} />;
      })}
    </svg>
  );
};

const T_DARK = 15.0, T_C3 = 15.8, T_FORM = 19.15, T_BOOM = 20.0, T_TXT = 20.45;

const Mystery: React.FC<{ t: number }> = ({ t }) => {
  const dk = prog(t, T_DARK, 1.0) * (1 - prog(t, T_BOOM, 0.7));
  if (dk <= 0) return null;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 48%, rgba(40,52,150,0.55) 0%, rgba(11,16,56,0.93) 62%, rgba(5,8,30,0.98) 100%)`, opacity: dk }} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: dk }}>
        {Array.from({ length: 46 }, (_, i) => { const sp = 12 + (i * 7) % 22; const x = (i * 241) % 1080 + 30 * Math.sin(t * 0.7 + i), y = 1980 - ((t * sp * 4 + i * 97) % 2100); return <circle key={i} cx={x} cy={y} r={2 + (i % 4)} fill={i % 5 === 0 ? "#ff7b7c" : "#9fb0ff"} opacity={0.25 + 0.35 * Math.abs(Math.sin(t * 1.3 + i))} />; })}
        {[0, 1, 2].map((i) => <circle key={i} cx={540} cy={930} r={330 + i * 90 + 14 * Math.sin(t * 1.6 + i)} fill="none" stroke="#8ea0ff" strokeWidth={2} opacity={0.18 - i * 0.04} strokeDasharray={`${20 + i * 14} ${26}`} transform={`rotate(${t * (14 - i * 9) * (i % 2 ? -1 : 1)} 540 930)`} />)}
      </svg>
    </>
  );
};

const Countdown: React.FC<{ t: number }> = ({ t }) => {
  if (t < T_C3 || t > T_BOOM) return null;
  const nums = [{ n: "3", a: T_C3 }, { n: "2", a: T_C3 + 0.95 }, { n: "1", a: T_C3 + 1.9 }, { n: "0", a: T_C3 + 2.85 }];
  const cur = [...nums].reverse().find((x) => t >= x.a)!; const q = t - cur.a;
  if (t >= T_FORM) return null;
  const sc = 1 + 0.9 * (1 - eo(prog(q, 0, 0.28))) - 0.05 * prog(q, 0.4, 0.5);
  const op = cl(q * 8) * (1 - prog(q, 0.8, 0.15));
  const zero = cur.n === "0";
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <circle cx={540} cy={930} r={300 - 140 * eo(prog(q, 0, 0.95))} fill="none" stroke={zero ? RED : "#fff"} strokeWidth={6} opacity={0.5 * (1 - prog(q, 0.55, 0.4))} />
      <circle cx={540} cy={930} r={250} fill="none" stroke="#8ea0ff" strokeWidth={10} strokeDasharray={`${1570 * (1 - prog(q, 0, 0.95))} 2000`} transform="rotate(-90 540 930)" opacity={0.55} />
      <text x={540 + (q < 0.15 ? Math.sin(q * 300) * 10 : 0)} y={930} fontSize={480} fontWeight={900} fontFamily={FONT} textAnchor="middle" dominantBaseline="central" fill={zero ? RED : "#fff"} opacity={op} transform={`translate(0 0) scale(${sc})`} style={{ transformOrigin: "540px 930px", filter: `drop-shadow(0 0 40px ${zero ? "rgba(219,64,65,0.9)" : "rgba(142,160,255,0.8)"})` }}>{cur.n}</text>
    </svg>
  );
};

const Boom: React.FC<{ t: number }> = ({ t }) => {
  // 2027 se matérialise (glitch) puis éclate en éclats lumineux
  const f = prog(t, T_FORM, 0.8); const q = t - T_BOOM;
  const cols = [RED, "#fff", "#ffd21f", "#8ea0ff", "#25D366"];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {t >= T_FORM && t < T_BOOM && (() => { const g = Math.sin(t * 70) * (1 - f) * 18; const pulse = 1 + 0.05 * Math.sin((t - T_FORM) * 18) + 0.12 * prog(t, T_BOOM - 0.35, 0.35); return (
        <g transform={`translate(540 930) scale(${(0.6 + 0.4 * eo(f)) * pulse})`} opacity={cl(f * 3)}>
          <text x={g} y={0} fontSize={330} fontWeight={900} fontFamily={FONT} textAnchor="middle" dominantBaseline="central" fill="#00e1ff" opacity={0.55 * (1 - f)}>2027</text>
          <text x={-g} y={0} fontSize={330} fontWeight={900} fontFamily={FONT} textAnchor="middle" dominantBaseline="central" fill={RED} opacity={0.6 * (1 - f)}>2027</text>
          <text x={0} y={0} fontSize={330} fontWeight={900} fontFamily={FONT} textAnchor="middle" dominantBaseline="central" fill="#fff" style={{ filter: "drop-shadow(0 0 50px rgba(255,255,255,0.8)) drop-shadow(0 0 20px rgba(219,64,65,0.9))" }}>2027</text>
        </g>); })()}
      {q > 0 && q < 2.2 && <>
        <circle cx={540} cy={930} r={40 + 1500 * eo(prog(q, 0, 0.8))} fill="none" stroke="#fff" strokeWidth={26 * (1 - prog(q, 0, 0.8))} opacity={1 - prog(q, 0, 0.8)} />
        <circle cx={540} cy={930} r={30 + 1100 * eo(prog(q, 0.1, 0.9))} fill="none" stroke={RED} strokeWidth={14 * (1 - prog(q, 0.1, 0.9))} opacity={0.8 * (1 - prog(q, 0.1, 0.9))} />
        {Array.from({ length: 110 }, (_, i) => {
          const ang = (i * 137.508) * Math.PI / 180, sp = 380 + ((i * 71) % 760), life = 1.1 + (i % 7) * 0.15; const p = q / life; if (p >= 1) return null;
          const x = 540 + Math.cos(ang) * sp * eo(Math.min(1, q / 0.9)) * 1.1 + (i % 3 - 1) * 20 * q, y = 930 + Math.sin(ang) * sp * eo(Math.min(1, q / 0.9)) * 1.1 + 520 * q * q * 0.5;
          const w = 14 + (i % 5) * 9;
          return <rect key={i} x={x - w / 2} y={y - w / 2} width={w} height={w * (i % 2 ? 0.5 : 1.4)} fill={cols[i % 5]} opacity={1 - p * p} transform={`rotate(${q * (300 + i * 7)} ${x} ${y})`} />;
        })}
        {Array.from({ length: 12 }, (_, i) => { const ang = i * 30 * Math.PI / 180, r = 120 + 900 * eo(prog(q, 0, 0.6)); return <path key={i} d={`M540 930 L${540 + Math.cos(ang) * r} ${930 + Math.sin(ang) * r}`} stroke="#fff" strokeWidth={6 * (1 - prog(q, 0, 0.6))} opacity={0.8 * (1 - prog(q, 0, 0.6))} />; })}
      </>}
      {q > -0.02 && q < 0.35 && <rect width={1080} height={1920} fill="#fff" opacity={1 - q / 0.35} />}
    </svg>
  );
};

export const NewYear: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const clips = ["n1", "n2", "n3", "n4", "n5"];
  const blurG = ei(prog(t, 13.9, 1.4)) * 26;
  // logo : en haut tout le long (clair sur fond sombre), puis il descend au centre pour l'outro
  const lg = eo(prog(t, T_TXT, 0.9)); const ls = 0.217 + (0.78 - 0.217) * lg;
  const lx = 540 - (1013.44 * ls) / 2, ly = 268 + (600 - 268) * lg;
  const dark = prog(t, T_DARK, 1.0) * (1 - prog(t, T_BOOM, 0.7));
  const mixc = (c: string) => (dark > 0.5 && c === NAVY ? "#ffffff" : c);
  const tx = prog(t, T_TXT + 0.9, 0.6), ty = prog(t, T_TXT + 1.5, 0.6);
  const ENDX = prog(t, T_BOOM, 0.6);
  return (
    <FontLoader>
      <AbsoluteFill style={{ background: "#eef0f5", overflow: "hidden", fontFamily: FONT }}>
        <div style={{ position: "absolute", inset: 0, filter: `blur(${blurG}px)`, transform: `scale(${1 + 0.04 * prog(t, 13.9, 3)})` }}>
          {clips.map((c, i) => {
            const lt = t - i * CLIP; if (lt < -0.05 || lt > CLIP + 0.05) return null;
            const bin = i ? (1 - eo(prog(lt, 0, 0.3))) : 0, bout = i < 4 ? ei(prog(lt, CLIP - 0.22, 0.22)) : 0;
            const b = Math.max(bin, bout) * 22, sc = 1 + 0.14 * (i ? (1 - eo(prog(lt, 0, 0.3))) : 0) + 0.14 * bout;
            return (
              <Sequence key={c} from={i * CLIP * FPS} durationInFrames={CLIP * FPS + 2}>
                <div style={{ position: "absolute", inset: 0, filter: `blur(${b}px)`, transform: `scale(${sc})` }}>
                  <OffthreadVideo src={staticFile(`ny/${c}.mp4`)} muted style={{ width: 1080, height: 1920 }} />
                  {i >= 1 && <HeadBadge clip={c} lt={lt} logo={i >= 3} />}
                </div>
              </Sequence>
            );
          })}
          <Sequence from={T_OUT * FPS}><Freeze frame={0}><OffthreadVideo src={staticFile("ny/n5.mp4")} startFrom={86} muted style={{ width: 1080, height: 1920 }} /></Freeze></Sequence>
        </div>
        <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.45)", opacity: prog(t, T_BOOM, 0.5) * 1 }} />
        <YearCounter t={t} />
        <Mystery t={t} />
        <Countdown t={t} />
        <Boom t={t} />
        <Confetti t={t - T_TXT} />
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <g transform={`translate(${lx} ${ly}) scale(${ls})`}>{LOGO_PATHS.map((p, i) => (p.rect ? <rect key={i} x={p.rect[0]} y={p.rect[1]} width={p.rect[2]} height={p.rect[3]} fill={mixc(NAVY)} /> : <path key={i} d={p.d} fill={p.c === "r" ? RED : mixc(NAVY)} />))}</g>
          {t > T_TXT + 0.4 && [[160, 560, 34], [930, 520, 26], [120, 1380, 28], [960, 1330, 36]].map(([x, y, r], i) => <Spark key={i} x={x} y={y + 10 * Math.sin(t * 4 + i)} r={r * elastic(prog(t, T_TXT + 0.5 + i * 0.12, 0.5), 1.3, 0.5) * (0.85 + 0.2 * Math.sin(t * 6 + i))} c={i % 2 ? RED : "#ffd21f"} />)}
        </svg>
        <div style={{ position: "absolute", left: 0, top: 860, width: 1080, textAlign: "center", whiteSpace: "nowrap", opacity: cl(tx * 3), transform: `translateY(${(1 - eo(tx)) * 50}px) scale(${0.9 + 0.1 * elastic(tx, 1.4, 0.5)})`, fontWeight: 900, fontSize: 98, lineHeight: 1.15, color: NAVY }}>
          Bonne Année <span style={{ color: RED }}>2027</span>
        </div>
        <div dir="rtl" style={{ position: "absolute", left: 50, top: 1040, width: 980, textAlign: "center", opacity: cl(ty * 3), transform: `translateY(${(1 - eo(ty)) * 40}px)`, fontWeight: 800, fontSize: 46, lineHeight: 1.55, color: NAVY }}>
          مع Comptoir GEP، التغيير ما عادش <span style={{ color: RED }}>خيار...</span> ولا <span style={{ color: RED }}>ضروري.</span>
        </div>
      </AbsoluteFill>
    </FontLoader>
  );
};
