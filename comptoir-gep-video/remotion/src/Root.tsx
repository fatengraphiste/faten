import React from "react";
import { Composition } from "remotion";
import { GepTech } from "./GepTech";
import { GepIso } from "./iso/GepIso";
import { Livraison } from "./Livraison";
import { Cover } from "./Cover";
import { Precontrainte } from "./prec/Precontrainte";
import { CoverPrec } from "./prec/CoverPrec";
import { BetoVideo } from "./beto/BetoVideo";
import { BetoV2 } from "./beto/BetoV2";
import { BetoV3 } from "./beto/BetoV3";
import { BetoV4 } from "./beto/BetoV4";
import { BetoV5 } from "./beto/BetoV5";
import { BetoMason } from "./beto/BetoMason";
import { BetoCoverSerie } from "./beto/BetoCoverSerie";
import { NewYear, NY_FRAMES } from "./NewYear";
import { BetoCover } from "./beto/BetoCover";
import { BetoSheet } from "./beto/BetoSheet";
import { BetoS1, BetoS2, BetoS3, BetoS4, BetoS5, BetoS6, BetoS7, BetoS8, totalFrames } from "./beto/BetoSerie";
import { CoverBeto } from "./beto/CoverBeto";
import { TruckImage } from "./TruckImage";
import { TruckPlanet } from "./TruckPlanet";
import { CamionMap, MAP_FRAMES } from "./CamionMap";
import { CoverMap } from "./CoverMap";
import { FouchanaReel, REEL_FRAMES } from "./FouchanaReel";
import { FouchanaReel2, REEL2_FRAMES } from "./FouchanaReel2";
import { BabMontage, BAB_FRAMES } from "./bab/BabMontage";
import { CoverBab } from "./bab/CoverBab";
import { CamionUser, CamionUser2, CamionUser3, partFrames } from "./CamionUser";
import { CoverIso } from "./CoverIso";
export const FPS = 30;
export const TOTAL = 2175; // 72.5 s = 67.5 s de voix + outro 5 s
export const Root: React.FC = () => (
  <>
    <Composition id="GepTech" component={GepTech} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
    <Composition id="GepIso" component={GepIso} durationInFrames={2179} fps={FPS} width={1080} height={1920} />
    <Composition id="Livraison" component={Livraison} durationInFrames={972} fps={FPS} width={1080} height={1920} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="CoverIso" component={CoverIso} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="Precontrainte" component={Precontrainte} durationInFrames={2080} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoVideo" component={BetoVideo} durationInFrames={1170} fps={FPS} width={1080} height={1920} />
    <Composition id="CoverPrec" component={CoverPrec} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoV2" component={BetoV2} durationInFrames={1210} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoV3" component={BetoV3} durationInFrames={1160} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoV4" component={BetoV4} durationInFrames={1160} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoV5" component={BetoV5} durationInFrames={1160} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoMason" component={BetoMason} durationInFrames={330} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoCoverSerie" component={BetoCoverSerie} durationInFrames={1} fps={FPS} width={1080} height={1920} defaultProps={{ num: 1, l1: "dalle", l2: "alvéolée" }} />
    <Composition id="NewYear" component={NewYear} durationInFrames={NY_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoCover" component={BetoCover} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoSheet" component={BetoSheet} durationInFrames={1} fps={FPS} width={2400} height={1560} />
    <Composition id="BetoS1" component={BetoS1} durationInFrames={totalFrames(1)} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoS2" component={BetoS2} durationInFrames={totalFrames(2)} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoS8" component={BetoS8} durationInFrames={totalFrames(8)} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoS7" component={BetoS7} durationInFrames={totalFrames(7)} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoS6" component={BetoS6} durationInFrames={totalFrames(6)} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoS5" component={BetoS5} durationInFrames={totalFrames(5)} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoS4" component={BetoS4} durationInFrames={totalFrames(4)} fps={FPS} width={1080} height={1920} />
    <Composition id="BetoS3" component={BetoS3} durationInFrames={totalFrames(3)} fps={FPS} width={1080} height={1920} />
    <Composition id="CoverBeto" component={CoverBeto} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="TruckImage" component={TruckImage} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="TruckPlanet" component={TruckPlanet} durationInFrames={720} fps={FPS} width={1080} height={1920} />
    <Composition id="CamionUser" component={CamionUser} durationInFrames={partFrames(1)} fps={FPS} width={1080} height={1920} />
    <Composition id="CamionMap" component={CamionMap} durationInFrames={MAP_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="FouchanaReel2" component={FouchanaReel2} durationInFrames={REEL2_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="FouchanaReel" component={FouchanaReel} durationInFrames={REEL_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="CoverMap" component={CoverMap} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="CoverBab" component={CoverBab} durationInFrames={1} fps={FPS} width={1080} height={1920} />
    <Composition id="BabMontage" component={BabMontage} durationInFrames={BAB_FRAMES} fps={FPS} width={1080} height={1920} />
    <Composition id="CamionUser2" component={CamionUser2} durationInFrames={partFrames(2)} fps={FPS} width={1080} height={1920} />
    <Composition id="CamionUser3" component={CamionUser3} durationInFrames={partFrames(3)} fps={FPS} width={1080} height={1920} />
  </>
);
