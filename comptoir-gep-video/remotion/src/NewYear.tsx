import React from "react";
import { AbsoluteFill, Sequence, OffthreadVideo, Freeze, staticFile, useCurrentFrame } from "remotion";
import { FontLoader } from "./fonts";
import { FONT } from "./lib";
import { LOGO_PATHS } from "./logo";
import { NAVY, RED, cl, eo, ei, elastic, prog, Burst, Spark } from "./beto/BetoV5";

// Vœux 2027 — 9:16, 30 fps, 20,5 s : 5 clips, compteur d'années, bulle WhatsApp, flou, outro.
const FPS = 30, CLIP = 3, T_OUT = 15, TOTAL = 20.5;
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

const Bubble: React.FC<{ t: number }> = ({ t }) => {
  const q = t - T_MSG; if (q < 0 || q > 2.3) return null;
  const s = elastic(prog(q, 0, 0.55), 1.8, 0.5) * (1 - prog(q, 2.0, 0.3)); const fl = 6 * Math.sin(q * 5);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {[0, 0.18].map((d, i) => { const p = prog(q, d, 0.7); return p > 0 && p < 1 ? <circle key={i} cx={735} cy={720} r={80 + eo(p) * 330} fill="none" stroke="#25D366" strokeWidth={8} opacity={0.6 * (1 - p)} /> : null; })}
      <g transform={`translate(735 ${720 + fl}) scale(${s})`}>
        <path d="M-300 -90 Q-300 -120 -270 -120 H270 Q300 -120 300 -90 V70 Q300 100 270 100 H-150 L-215 150 L-205 100 H-270 Q-300 100 -300 70 Z" fill="#25D366" stroke="#fff" strokeWidth={8} strokeLinejoin="round" style={{ filter: "drop-shadow(0 16px 20px rgba(25,34,109,0.3))" }} />
        <g transform="translate(-268 -82)"><circle r={30} fill="#fff" /><path d="M-13 14 A16 16 0 1 1 -3 20 L-16 24Z M-6 -7 q0 11 11 11 l4 -4 -6 -3 -3 3 c-3 -1 -6 -4 -7 -7 l3 -3 -3 -6Z" fill="#25D366" /></g>
        <text x={0} y={22} fontSize={50} fontWeight={900} fill="#fff" textAnchor="middle" fontFamily={FONT} direction="rtl">إبدأ معانا... لازمك تغيير</text>
        <text x={262} y={82} fontSize={24} fontWeight={700} fill="#eafff1" textAnchor="end" fontFamily="Arial">10:45 ✓✓</text>
      </g>
    </svg>
  );
};

const Confetti: React.FC<{ t: number }> = ({ t }) => {
  const q = t - T_OUT - 0.5; if (q < 0) return null;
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

export const NewYear: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const clips = ["n1", "n2", "n3", "n4", "n5"];
  const blurG = ei(prog(t, 13.9, 1.6)) * 26 + (t > T_OUT ? 0 : 0);
  // logo : en haut tout le long, puis il descend au centre dans l'outro
  const lg = eo(prog(t, T_OUT + 0.1, 0.9)); const ls = 0.217 + (0.78 - 0.217) * lg;
  const lx = 540 - (1013.44 * ls) / 2, ly = 268 + (600 - 268) * lg;
  const tx = prog(t, T_OUT + 1.0, 0.6), ty = prog(t, T_OUT + 1.5, 0.6);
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
                </div>
              </Sequence>
            );
          })}
          <Sequence from={T_OUT * FPS}><Freeze frame={0}><OffthreadVideo src={staticFile("ny/n5.mp4")} startFrom={86} muted style={{ width: 1080, height: 1920 }} /></Freeze></Sequence>
        </div>
        <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.45)", opacity: prog(t, T_OUT, 0.8) }} />
        <YearCounter t={t} />
        <Bubble t={t} />
        <Burst t={t} t0={T_MSG} cx={735} cy={720} n={18} d={330} life={0.9} seed={61} />
        <Confetti t={t} />
        <Burst t={t} t0={T_OUT + 0.6} cx={540} cy={900} n={26} d={650} life={1.2} seed={62} />
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <g transform={`translate(${lx} ${ly}) scale(${ls})`}>{LOGO_PATHS.map((p, i) => (p.rect ? <rect key={i} x={p.rect[0]} y={p.rect[1]} width={p.rect[2]} height={p.rect[3]} fill={NAVY} /> : <path key={i} d={p.d} fill={p.c === "r" ? RED : NAVY} />))}</g>
          {t > T_OUT + 0.8 && [[160, 560, 34], [930, 520, 26], [120, 1380, 28], [960, 1330, 36]].map(([x, y, r], i) => <Spark key={i} x={x} y={y + 10 * Math.sin(t * 4 + i)} r={r * elastic(prog(t, T_OUT + 0.9 + i * 0.12, 0.5), 1.3, 0.5) * (0.85 + 0.2 * Math.sin(t * 6 + i))} c={i % 2 ? RED : "#ffd21f"} />)}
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
