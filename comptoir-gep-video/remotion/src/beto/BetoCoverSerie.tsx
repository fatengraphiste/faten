import React, { useEffect, useState } from "react";
import { AbsoluteFill, staticFile, delayRender, continueRender } from "remotion";
import { FontLoader } from "../fonts";
import { FONT } from "../lib";
import { NAVY, RED, Logo, Stripes } from "./BetoV5";
import { EpBadge } from "./BetoSerie";

// Cover de la série Béto (9:16) : logo animé figé + badge numéro d'épisode + sujet
export const BetoCoverSerie: React.FC<{ num: number; l1: string; l2: string }> = ({ num, l1, l2 }) => {
  const [h] = useState(() => delayRender("logo"));
  useEffect(() => { const im = new Image(); im.onload = im.onerror = () => continueRender(h); im.src = staticFile("beto/logo_hook.png"); }, [h]);
  return (
    <FontLoader>
      <AbsoluteFill style={{ background: "linear-gradient(180deg,#ffffff 0%,#f1f3f9 100%)", fontFamily: FONT, overflow: "hidden" }}>
        <Stripes t={3} t0={-0.5} k={1} />
        <div style={{ position: "absolute", left: 540 - 430, top: 905 - 473 - 60, width: 860, height: 946, filter: "drop-shadow(0 22px 26px rgba(25,34,109,0.22))" }}><img src={staticFile("beto/logo_hook.png")} style={{ width: "100%", height: "100%" }} /></div>
        <EpBadge num={num} />
        <div dir="rtl" style={{ position: "absolute", top: 1625, width: 1080, textAlign: "center", fontSize: 88, fontWeight: 900, lineHeight: 1.2 }}><div style={{ color: NAVY }}>{l1}</div><div style={{ color: RED }}>{l2}</div></div>
        <Logo a={1} />
      </AbsoluteFill>
    </FontLoader>
  );
};
