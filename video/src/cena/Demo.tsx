import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COR, FONTE } from "../tema";
import { Cartao, Numero, Recorte } from "../ui";

function TelaCheia({ arquivo, zoom = 1.04 }: { arquivo: string; zoom?: number }) {
  const frame = useCurrentFrame();
  const escala = interpolate(frame, [0, 150], [1, zoom], {
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#eef3f6" }}>
      <Img
        src={staticFile(arquivo)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${escala})`,
        }}
      />
    </AbsoluteFill>
  );
}

function Etiqueta({ children }: { children: string }) {
  return (
    <div
      style={{
        fontSize: 20,
        fontWeight: 800,
        letterSpacing: 1.2,
        textTransform: "uppercase",
        color: COR.aguaClara,
      }}
    >
      {children}
    </div>
  );
}

export function BeatZero() {
  return (
    <AbsoluteFill>
      <TelaCheia arquivo="00-mm.png" />
      <div style={{ position: "absolute", left: 48, bottom: 42 }}>
        <Cartao borda={COR.controlado} atraso={8}>
          <Etiqueta>Abertura · 0 mm</Etiqueta>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.05, marginTop: 6 }}>
            <span style={{ color: COR.controlado }}>0</span> pontos vermelhos
          </div>
          <div style={{ fontSize: 26, color: COR.textoMudo, marginTop: 6 }}>
            Sem chuva simulada, nenhum ponto fica crítico.
          </div>
        </Cartao>
      </div>
    </AbsoluteFill>
  );
}

export function BeatQuarenta() {
  return (
    <AbsoluteFill>
      <TelaCheia arquivo="40mm-1equipe.png" />
      <div style={{ position: "absolute", left: 48, bottom: 42 }}>
        <Cartao borda={COR.critico} atraso={6}>
          <Etiqueta>40 mm em 24 horas</Etiqueta>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1, marginTop: 4 }}>
            <span style={{ color: COR.critico }}>
              <Numero de={0} para={18} inicio={8} duracao={18} />
            </span>{" "}
            críticos
          </div>
          <div style={{ fontSize: 26, color: COR.textoMudo, marginTop: 8 }}>
            A previsão sobe e o mapa pinta as bocas de lobo.
          </div>
        </Cartao>
      </div>
    </AbsoluteFill>
  );
}

export function BeatRota() {
  const frame = useCurrentFrame();
  const pulso = 0.45 + Math.sin(frame / 5) * 0.55;
  return (
    <AbsoluteFill>
      <TelaCheia arquivo="40mm-1equipe.png" zoom={1.08} />
      <div style={{ position: "absolute", left: 48, bottom: 42, display: "flex", gap: 18 }}>
        <Cartao borda="#2563eb" atraso={4}>
          <Etiqueta>1 equipe · rota preventiva</Etiqueta>
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.05, marginTop: 6 }}>
            12 na rota
          </div>
          <div style={{ fontSize: 24, color: COR.textoMudo, marginTop: 6 }}>
            Capacidade de 12 pontos no turno.
          </div>
        </Cartao>
        <Cartao borda={COR.critico} atraso={12} style={{ minWidth: 340 }}>
          <Etiqueta>O que fica de fora</Etiqueta>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1, marginTop: 4, color: COR.critico }}>
            <Numero de={0} para={6} inicio={14} /> descobertos
          </div>
          <div style={{ marginTop: 8, fontSize: 22, fontWeight: 700, opacity: pulso }}>
            Pulsam em vermelho. Não somem.
          </div>
        </Cartao>
      </div>
    </AbsoluteFill>
  );
}

export function BeatJurado() {
  const frame = useCurrentFrame();
  const mostraGestor = frame >= 100;
  const nota = Math.round(
    interpolate(frame, [112, 138], [60, 75], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const descobertos = Math.round(
    interpolate(frame, [124, 146], [6, 7], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const virouCritico = nota >= 68;

  return (
    <AbsoluteFill style={{ background: COR.fundo, fontFamily: FONTE }}>
      {mostraGestor ? (
        <TelaCheia arquivo="ponto17-nota60.png" zoom={1.02} />
      ) : (
        <AbsoluteFill>
          <div
            style={{
              position: "absolute",
              left: 36,
              top: 80,
              width: 600,
              height: 700,
              borderRadius: 28,
              overflow: "hidden",
              border: "4px solid #ffffff",
            }}
          >
            <Img
              src={staticFile("foto-jurado.jpg")}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                left: 16,
                bottom: 16,
                background: "rgba(6,36,51,0.9)",
                color: COR.texto,
                borderRadius: 12,
                padding: "10px 14px",
                fontWeight: 800,
                fontSize: 22,
              }}
            >
              Foto na boca de lobo
            </div>
          </div>
          <Recorte
            arquivo="relato-lixo.png"
            sx={690}
            sy={90}
            sw={540}
            sh={680}
            style={{
              position: "absolute",
              left: 656,
              top: 80,
              width: 600,
              height: 700,
              borderRadius: 28,
              border: `4px solid ${COR.simulado}`,
            }}
          />
          <Recorte
            arquivo="relato-mapa.png"
            sx={700}
            sy={200}
            sw={540}
            sh={640}
            style={{
              position: "absolute",
              left: 1276,
              top: 80,
              width: 600,
              height: 700,
              borderRadius: 28,
              border: `4px solid ${COR.aguaClara}`,
            }}
          />
        </AbsoluteFill>
      )}

      <div style={{ position: "absolute", left: 36, bottom: 28, right: 36, display: "flex", gap: 16 }}>
        <Cartao borda={COR.simulado} atraso={6} style={{ flex: 1.2 }}>
          <Etiqueta>Foto do jurado · Ponto 17</Etiqueta>
          <div style={{ fontSize: 36, fontWeight: 800, marginTop: 4 }}>Lixo ou folhas</div>
          <div style={{ fontSize: 22, color: COR.textoMudo, marginTop: 4 }}>
            Rua Luiz Maria · toque no mapa, sem login.
          </div>
        </Cartao>
        <Cartao borda={virouCritico ? COR.critico : COR.atencao} atraso={16}>
          <Etiqueta>Nota do Ponto 17</Etiqueta>
          <div style={{ fontSize: 60, fontWeight: 800, lineHeight: 1, marginTop: 4 }}>
            {nota <= 60 ? (
              <span style={{ color: COR.atencao }}>60</span>
            ) : (
              <>
                <span style={{ color: COR.atencao }}>60</span>
                <span style={{ color: COR.textoMudo }}> → </span>
                <span style={{ color: COR.critico }}>{nota}</span>
              </>
            )}
          </div>
          <div style={{ fontSize: 22, marginTop: 6 }}>
            {virouCritico ? "Atenção virou crítico." : "Ainda em atenção."}
          </div>
        </Cartao>
        <Cartao borda={COR.critico} atraso={24}>
          <Etiqueta>Descobertos</Etiqueta>
          <div style={{ fontSize: 60, fontWeight: 800, lineHeight: 1, marginTop: 4, color: COR.critico }}>
            {descobertos <= 6 ? "6" : `6 → ${descobertos}`}
          </div>
          <div style={{ fontSize: 22, color: COR.textoMudo, marginTop: 6 }}>
            A 1 equipe continua com 12 vagas.
          </div>
        </Cartao>
      </div>
    </AbsoluteFill>
  );
}

export function BeatDuas() {
  return (
    <AbsoluteFill style={{ background: COR.fundo }}>
      <Recorte
        arquivo="2equipes.png"
        sx={375}
        sy={175}
        sw={1545}
        sh={905}
        style={{ position: "absolute", inset: 0 }}
      />
      <div style={{ position: "absolute", left: 48, bottom: 42, display: "flex", gap: 18 }}>
        <Cartao borda={COR.controlado} atraso={6}>
          <Etiqueta>Decisão do gestor · +1 equipe</Etiqueta>
          <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.05, marginTop: 6 }}>
            2 equipes cobrem os{" "}
            <span style={{ color: COR.controlado }}>
              <Numero de={12} para={19} inicio={10} duracao={22} />
            </span>
          </div>
          <div style={{ fontSize: 26, color: COR.textoMudo, marginTop: 8 }}>
            Os 19 críticos entram na rota. Descobertos zeram antes da chuva.
          </div>
        </Cartao>
        <Cartao borda={COR.controlado} atraso={16} style={{ minWidth: 280 }}>
          <Etiqueta>Descobertos</Etiqueta>
          <div style={{ fontSize: 72, fontWeight: 800, color: COR.controlado, lineHeight: 1 }}>
            <Numero de={7} para={0} inicio={18} duracao={16} />
          </div>
        </Cartao>
      </div>
    </AbsoluteFill>
  );
}
