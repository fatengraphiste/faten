import React from "react";
import { AbsoluteFill } from "remotion";
import { IsoFonts } from "../iso/fonts";
import { NAVY, YEL as RED, FONT } from "../iso/theme";
import { LOGO_PATHS } from "../logo";
import TL from "./timeline.json";
import { World, FrontStick, P } from "./BabMontage";

// Couverture 9:16 — zone utile 4:5 (y 285–1635) : tout le contenu y est contenu
export const CoverBab: React.FC = () => {
  const t = TL.result + 0.6;
  const f = P(1.0, 0.5, 0.35);
  return (
    <IsoFonts>
      <AbsoluteFill style={{ background: "#fff", fontFamily: FONT, direction: "rtl" }}>
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <g transform="translate(540 345) scale(0.26) translate(-485 -125)">
            {LOGO_PATHS.map((p, i) => (p.rect ? <rect key={i} x={p.rect[0]} y={p.rect[1]} width={p.rect[2]} height={p.rect[3]} fill={NAVY} /> : <path key={i} d={p.d} fill={p.c === "r" ? RED : NAVY} />))}
          </g>
          <defs><clipPath id="cb"><rect x={150} y={700} width={860} height={900} /></clipPath></defs>
          <g clipPath="url(#cb)"><g transform={`translate(480 1180) scale(1.3) translate(${-f[0]} ${-f[1]})`}><World t={t} pi={9} /></g></g>
          <FrontStick x={880} y={1520} s={0.95} lt={1.0} wave />
        </svg>
        <div style={{ position: "absolute", left: 50, right: 50, top: 420, textAlign: "center", color: NAVY, fontWeight: 800 }}>
          <div style={{ fontSize: 118, lineHeight: 1.18 }}>تحب تبني حيط</div>
          <div style={{ fontSize: 84, lineHeight: 1.3 }}>بالـ <span dir="ltr" style={{ unicodeBidi: "isolate", display: "inline-block", background: RED, color: "#fff", borderRadius: 22, padding: "0 24px" }}>Bloc à Bancher</span> ؟</div>
          <div style={{ fontSize: 52, fontWeight: 700, marginTop: 26, opacity: 0.8 }}>تبع معايا <span dir="ltr" style={{ unicodeBidi: "isolate", display: "inline-block" }}>les étapes</span></div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", color: NAVY, fontWeight: 700, fontSize: 38, opacity: 0.75 }}>Comptoir GEP · Bloc à bancher · 8 étapes</div>
      </AbsoluteFill>
    </IsoFonts>
  );
};
