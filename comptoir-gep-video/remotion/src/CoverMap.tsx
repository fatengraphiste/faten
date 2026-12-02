import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { FontLoader } from "./fonts";
import { LOGO_PATHS } from "./logo";

const NAVY = "#19226d", RED = "#db4041", FONTF = "GEPF, Cairo, sans-serif";
const fade = "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 100%)";
// Couverture 9:16 — zone utile 4:5 (y 285–1635) : tout le contenu y est contenu
export const CoverMap: React.FC = () => (
  <FontLoader>
    <AbsoluteFill style={{ background: "#fff", fontFamily: FONTF, direction: "rtl" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <g transform="translate(540 345) scale(0.26) translate(-485 -125)">
          {LOGO_PATHS.map((p, i) => (p.rect ? <rect key={i} x={p.rect[0]} y={p.rect[1]} width={p.rect[2]} height={p.rect[3]} fill={NAVY} /> : <path key={i} d={p.d} fill={p.c === "r" ? RED : NAVY} />))}
        </g>
      </svg>
      <div style={{ position: "absolute", left: 50, right: 50, top: 410, textAlign: "center", color: NAVY, fontWeight: 800 }}>
        <div style={{ fontSize: 100, lineHeight: 1.2, whiteSpace: "nowrap" }}>سلعة متاعك توصل</div>
        <div style={{ fontSize: 86, lineHeight: 1.3 }}><span style={{ display: "inline-block", background: RED, color: "#fff", borderRadius: 24, padding: "0 30px" }}>لوين إنت موجود !</span></div>
        <div style={{ fontSize: 46, fontWeight: 700, marginTop: 18, opacity: 0.8 }}>من <span dir="ltr" style={{ unicodeBidi: "isolate", display: "inline-block" }}>Bizerte</span> لـ <span dir="ltr" style={{ unicodeBidi: "isolate", display: "inline-block" }}>Tataouine</span> · كل تونس</div>
      </div>
      <div style={{ position: "absolute", left: 183, top: 815, width: 713, height: 820, overflow: "hidden", WebkitMaskImage: fade, WebkitMaskComposite: "source-in", maskImage: fade, maskComposite: "intersect" }}>
        <Img src={staticFile("cover_map_scene.png")} style={{ position: "absolute", left: -183 * 0.0, top: -235 * 0.66, width: 1080 * 0.66, height: 1920 * 0.66 }} />
      </div>
    </AbsoluteFill>
  </FontLoader>
);
