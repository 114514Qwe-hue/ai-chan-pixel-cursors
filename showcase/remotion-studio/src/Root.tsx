import React from "react";
import { Composition } from "remotion";
import { ShowcaseA } from "./ShowcaseA";
import { SoloShowcase } from "./SoloShowcase";
import { TIMELINE } from "./data/assets";
import { SOLO_CONFIG } from "./data/soloCatalog";
import { SCREEN_H, SCREEN_W } from "./engine/worldLayout";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GeminiScrollShowcase"
        component={ShowcaseA}
        durationInFrames={TIMELINE.totalFrames}
        fps={TIMELINE.fps}
        width={SCREEN_W}
        height={SCREEN_H}
      />
      <Composition
        id="GeminiSoloShowcase32"
        component={SoloShowcase}
        durationInFrames={SOLO_CONFIG.totalFrames}
        fps={SOLO_CONFIG.fps}
        width={SOLO_CONFIG.width}
        height={SOLO_CONFIG.height}
      />
    </>
  );
};
