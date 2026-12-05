import { AbsoluteFill, Sequence } from "remotion";
import { BeatDuas, BeatJurado, BeatQuarenta, BeatRota, BeatZero } from "./cena/Demo";
import { Fecho } from "./cena/Fecho";
import { Problema } from "./cena/Problema";
import { Titulo } from "./cena/Titulo";
import { COR } from "./tema";
import { FaixaSimulado } from "./ui";

export const FPS = 30;
export const LARGURA = 1920;
export const ALTURA = 1080;
/** 55 s: título 5, problema 10, demo 30, fecho 10. */
export const DURACAO_FRAMES = 55 * FPS;

const TITULO = 5 * FPS;
const PROBLEMA = 10 * FPS;
const DEMO = 30 * FPS;
const FECHO = 10 * FPS;

export function DemoVideo() {
  return (
    <AbsoluteFill style={{ background: COR.fundo }}>
      <Sequence durationInFrames={TITULO}>
        <Titulo />
      </Sequence>
      <Sequence from={TITULO} durationInFrames={PROBLEMA}>
        <Problema />
      </Sequence>
      <Sequence from={TITULO + PROBLEMA} durationInFrames={DEMO}>
        <AbsoluteFill>
          <Sequence durationInFrames={5 * FPS}>
            <BeatZero />
          </Sequence>
          <Sequence from={5 * FPS} durationInFrames={6 * FPS}>
            <BeatQuarenta />
          </Sequence>
          <Sequence from={11 * FPS} durationInFrames={6 * FPS}>
            <BeatRota />
          </Sequence>
          <Sequence from={17 * FPS} durationInFrames={8 * FPS}>
            <BeatJurado />
          </Sequence>
          <Sequence from={25 * FPS} durationInFrames={5 * FPS}>
            <BeatDuas />
          </Sequence>
        </AbsoluteFill>
      </Sequence>
      <Sequence from={TITULO + PROBLEMA + DEMO} durationInFrames={FECHO}>
        <Fecho />
      </Sequence>
      <FaixaSimulado />
    </AbsoluteFill>
  );
}
