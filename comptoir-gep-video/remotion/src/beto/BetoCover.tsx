import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { FontLoader } from "../fonts";
import { FONT } from "../lib";
import { Beto, useRig } from "./Beto";
import { NAVY, RED, Logo } from "./BetoV5";

// Cover de l'épisode 4 (9:16) : équipements de sécurité, Béto pouces levés
export const BetoCover: React.FC = () => {
  const svg = useRig();
  return (
    <FontLoader>
      <AbsoluteFill style={{ background: "#fff", fontFamily: FONT }}>
        <div style={{ position: "absolute", top: 395, width: 1080, textAlign: "center", color: NAVY, fontSize: 118, fontWeight: 900, lineHeight: 1.15 }} dir="rtl">السلامة <span style={{ color: RED }}>قبل كلشي</span></div>
        <div style={{ position: "absolute", top: 590, left: 90, width: 900, height: 620, overflow: "hidden", borderRadius: 0 }}>
          <img src={staticFile("beto/cover_p3.png")} style={{ position: "absolute", left: 0, top: -350, width: 900, height: 1600 }} />
        </div>
        <div style={{ position: "absolute", top: 1235, width: 1080, textAlign: "center", color: NAVY, fontSize: 60, fontWeight: 800, letterSpacing: 1 }}>Casque <span style={{ color: RED }}>•</span> Gilet <span style={{ color: RED }}>•</span> Bottes</div>
        {svg && <div style={{ position: "absolute", left: 540 - 250, top: 1340 }}><Beto svg={svg} width={500} s={{ t: 0, l: "fist", r: "fist", v: "open", raise: 0, walking: false, wiggle: false, talking: false }} /></div>}
        <Logo a={1} />
      </AbsoluteFill>
    </FontLoader>
  );
};
