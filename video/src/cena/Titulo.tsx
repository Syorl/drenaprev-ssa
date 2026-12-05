import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE } from "../tema";
import { Chuva, LogoGota, entra } from "../ui";

export function Titulo() {
  const frame = useCurrentFrame();
  const logo = entra(frame, 4, 18);
  const escala = interpolate(frame, [4, 22], [0.82, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titulo = entra(frame, 14, 16);
  const frase = entra(frame, 32, 18);

  return (
    <AbsoluteFill style={{ background: COR.fundo, fontFamily: FONTE }}>
      <Chuva densidade={36} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          display: "flex",
          flexDirection: "column",
          padding: "80px 120px 40px",
        }}
      >
        <div style={{ opacity: logo.opacity, transform: `scale(${escala})` }}>
          <LogoGota tamanho={148} />
        </div>
        <h1
          style={{
            margin: "18px 0 0",
            fontSize: 108,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: -1.5,
            color: COR.texto,
            opacity: titulo.opacity,
            transform: `translateY(${titulo.y}px)`,
          }}
        >
          DrenaPrev SSA
        </h1>
        <p
          style={{
            margin: "28px 0 0",
            maxWidth: 1280,
            textAlign: "center",
            fontSize: 44,
            lineHeight: 1.25,
            fontWeight: 650,
            color: COR.aguaClara,
            opacity: frase.opacity,
            transform: `translateY(${frase.y}px)`,
          }}
        >
          A chuva tem previsão, então a limpeza pode ter prioridade.
        </p>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
