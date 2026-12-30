import React from "react";
import { Beto, useRig, BetoState } from "./Beto";

const base: BetoState = { t: 0, l: "down", r: "down", v: "closed", raise: 0, walking: false, wiggle: false, talking: false };
const cells: { n: string; s: Partial<BetoState> }[] = [
  { n: "Repos · bouche fermée", s: {} },
  { n: "Mains aux hanches", s: { l: "hips", r: "hips" } },
  { n: "Salue (main qui bouge)", s: { l: "down", r: "wave", wiggle: true, t: 0.14, v: "open" } },
  { n: "Présente (bras ouverts)", s: { l: "open", r: "open", v: "mid" } },
  { n: "Accueille (bras levés)", s: { l: "up", r: "up", v: "open" } },
  { n: "Poings fermés", s: { l: "fist", r: "fist", v: "mid" } },
  { n: "Parle · bouche mi-ouverte", s: { v: "mid", talking: true } },
  { n: "Parle · bouche ouverte", s: { v: "open" } },
  { n: "Parle · bouche en « o »", s: { v: "o" } },
  { n: "Clignement des yeux", s: { t: 4.2 * 0.97 } },
  { n: "Marche", s: { walking: true, raise: 1, t: 0.2 } },
  { n: "Salue + parle", s: { l: "hips", r: "wave", wiggle: true, t: 0.14, v: "o" } },
];
export const BetoSheet: React.FC = () => {
  const svg = useRig();
  const W = 600;
  return (
    <div style={{ width: 2400, height: 1560, background: "#fff", display: "grid", gridTemplateColumns: "repeat(4,600px)", gridAutoRows: 520, rowGap: 0, paddingTop: 30, fontFamily: "Arial, sans-serif" }}>
      {svg && cells.map((c) => (
        <div key={c.n} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Beto svg={svg} width={W} s={{ ...base, ...c.s }} />
          <div style={{ marginTop: 14, fontSize: 34, fontWeight: 700, color: "#19226d" }}>{c.n}</div>
        </div>
      ))}
    </div>
  );
};
