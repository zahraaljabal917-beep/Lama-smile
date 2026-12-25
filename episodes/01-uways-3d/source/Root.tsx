// @ts-nocheck
import React from "react";
import { Composition } from "remotion";
import { Film, FPS, FRAMES, WIDTH, HEIGHT } from "./Film";
export const Root: React.FC = () => (<>
  <Composition id="Hudhud1" component={Film} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ audio: true }} />
  <Composition id="Hudhud1Silent" component={Film} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ audio: false }} />
</>);
