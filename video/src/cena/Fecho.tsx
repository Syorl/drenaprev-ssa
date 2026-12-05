import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE } from "../tema";
import { LogoGota, entra } from "../ui";

const INDICADORES = [
  {
    titulo: "Críticos limpos antes da chuva",
    detalhe: "A rota sai antes da água subir.",
    cor: COR.critico,
  },
  {
    titulo: "Reincidência",
    detalhe: "O ponto atendido volta a entupir?",
    cor: COR.atencao,
  },
  {
    titulo: "Tempo até a limpeza",
    detalhe: "Do alerta ao fechamento em campo.",
    cor: COR.controlado,
  },
];

export function Fecho() {
  const frame = useCurrentFrame();
  const cabeca = entra(frame, 4, 16);
  const fraseForca = interpolate(frame, [150, 190], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: COR.fundo, fontFamily: FONTE }}>
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 96,
          right: 80,
          opacity: cabeca.opacity,
          transform: `translateY(${cabeca.y}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <LogoGota tamanho={72} />
          <div>
            <div style={{ color: COR.aguaClara, fontWeight: 800, letterSpacing: 1.2, fontSize: 20 }}>
              PILOTO NA CALÇADA
            </div>
            <h2 style={{ margin: "4px 0 0", color: COR.texto, fontSize: 52, lineHeight: 1.05 }}>
              Sem instalar um único sensor.
            </h2>
          </div>
        </div>
        <p style={{ margin: "14px 0 0", color: COR.textoMudo, fontSize: 26, maxWidth: 1100 }}>
          Navegador, previsão pública, rotina da prefeitura e foto do cidadão. Três indicadores medem o piloto.
        </p>
      </div>

      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          top: 340,
          display: "flex",
          gap: 22,
          opacity: 1 - fraseForca * 0.15,
        }}
      >
        {INDICADORES.map((item, i) => {
          const e = entra(frame, 20 + i * 12, 16);
          return (
            <div
              key={item.titulo}
              style={{
                flex: 1,
                background: COR.cartao,
                borderTop: `8px solid ${item.cor}`,
                borderRadius: 20,
                padding: "26px 24px",
                opacity: e.opacity,
                transform: `translateY(${e.y}px)`,
              }}
            >
              <div style={{ color: item.cor, fontWeight: 800, fontSize: 22 }}>0{i + 1}</div>
              <div style={{ color: COR.texto, fontWeight: 800, fontSize: 32, lineHeight: 1.15, marginTop: 8 }}>
                {item.titulo}
              </div>
              <div style={{ color: COR.textoMudo, fontSize: 22, marginTop: 10 }}>{item.detalhe}</div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          bottom: 48,
          textAlign: "center",
        }}
      >
        <div
          style={{
            color: COR.texto,
            fontWeight: 800,
            fontSize: 40 + fraseForca * 8,
            lineHeight: 1.2,
          }}
        >
          A chuva tem previsão, então a limpeza pode ter prioridade.
        </div>
      </div>
    </AbsoluteFill>
  );
}
