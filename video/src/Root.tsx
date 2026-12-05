import { Composition } from "remotion";
import { DemoVideo, DURACAO_FRAMES, FPS, ALTURA, LARGURA } from "./DemoVideo";

export function RemotionRoot() {
  return (
    <Composition
      id="DrenaPrevDemo"
      component={DemoVideo}
      durationInFrames={DURACAO_FRAMES}
      fps={FPS}
      width={LARGURA}
      height={ALTURA}
    />
  );
}
