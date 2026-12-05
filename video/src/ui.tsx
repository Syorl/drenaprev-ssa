import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COR, FONTE } from "./tema";

export function FaixaSimulado() {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 56,
        zIndex: 40,
        background: COR.simulado,
        color: COR.simuladoTexto,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
        fontFamily: FONTE,
        fontWeight: 800,
        fontSize: 24,
        letterSpacing: 0.2,
      }}
    >
      <span
        style={{
          width: 12,
          height: 12,
          borderRadius: 99,
          background: "#ca8a04",
          display: "inline-block",
        }}
      />
      Dados simulados — piloto Calçada
    </div>
  );
}

export function Chuva({ densidade = 28 }: { densidade?: number }) {
  const frame = useCurrentFrame();
  const gotas = Array.from({ length: densidade }, (_, i) => {
    const x = (i * 137) % 1920;
    const atraso = (i * 17) % 40;
    const y = ((frame * 18 + i * 80) % 1200) - 80;
    const h = 18 + (i % 5) * 6;
    return { x, y: y + atraso, h, o: 0.35 + (i % 4) * 0.1 };
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {gotas.map((g, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: g.x,
            top: g.y,
            width: 2,
            height: g.h,
            borderRadius: 2,
            background: COR.aguaClara,
            opacity: g.o,
            transform: "rotate(18deg)",
          }}
        />
      ))}
    </AbsoluteFill>
  );
}

export function LogoGota({ tamanho = 120 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden>
      <path d="M32 5C36 13 51 27 51 41A19 19 0 1 1 13 41C13 27 28 13 32 5Z" fill={COR.agua} />
      <g fill="#ffffff">
        <rect x="22" y="33" width="4" height="17" rx="2" />
        <rect x="30" y="32" width="4" height="20" rx="2" />
        <rect x="38" y="33" width="4" height="17" rx="2" />
      </g>
    </svg>
  );
}

export function entra(frame: number, atraso = 0, duracao = 16) {
  const t = frame - atraso;
  return {
    opacity: interpolate(t, [0, duracao * 0.7], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
    y: interpolate(t, [0, duracao], [26, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  };
}

export function Cartao({
  children,
  atraso = 0,
  borda = COR.aguaClara,
  style,
}: {
  children: ReactNode;
  atraso?: number;
  borda?: string;
  style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  const e = entra(frame, atraso);
  return (
    <div
      style={{
        opacity: e.opacity,
        transform: `translateY(${e.y}px)`,
        background: COR.cartao,
        border: `3px solid ${borda}`,
        borderRadius: 22,
        padding: "20px 26px",
        color: COR.texto,
        fontFamily: FONTE,
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Numero({
  de,
  para,
  inicio,
  duracao = 20,
}: {
  de: number;
  para: number;
  inicio: number;
  duracao?: number;
}) {
  const frame = useCurrentFrame();
  const v = interpolate(frame, [inicio, inicio + duracao], [de, para], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <>{Math.round(v)}</>;
}

/** Recorte de uma captura 1920×1080. O retângulo (sx,sy,sw,sh) preenche o bloco. */
export function Recorte({
  arquivo,
  sx,
  sy,
  sw,
  sh,
  style,
}: {
  arquivo: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  style?: CSSProperties;
}) {
  return (
    <div style={{ position: "relative", overflow: "hidden", ...style }}>
      <Img
        src={staticFile(arquivo)}
        style={{
          position: "absolute",
          width: `${(1920 / sw) * 100}%`,
          height: `${(1080 / sh) * 100}%`,
          left: `${(-sx / sw) * 100}%`,
          top: `${(-sy / sh) * 100}%`,
          maxWidth: "none",
        }}
      />
    </div>
  );
}
