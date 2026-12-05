import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COR, FONTE } from "../tema";
import { Chuva, entra } from "../ui";

function Boca({
  x,
  sujeira,
}: {
  x: number;
  sujeira: number;
}) {
  const folhas = [
    { cx: 28, cy: 22, rx: 14, ry: 8, rot: -20 },
    { cx: 70, cy: 18, rx: 16, ry: 9, rot: 24 },
    { cx: 48, cy: 40, rx: 12, ry: 7, rot: 8 },
    { cx: 90, cy: 36, rx: 13, ry: 8, rot: -12 },
  ];
  return (
    <g transform={`translate(${x} 430)`}>
      <rect x={0} y={0} width={150} height={92} rx={8} fill="#1f2937" />
      <rect x={8} y={8} width={134} height={76} rx={4} fill="#111827" />
      {Array.from({ length: 4 }, (_, linha) =>
        Array.from({ length: 6 }, (_, col) => (
          <rect
            key={`${linha}-${col}`}
            x={16 + col * 21}
            y={16 + linha * 16}
            width={12}
            height={8}
            rx={1}
            fill="#4b5563"
          />
        )),
      )}
      <ellipse cx={46} cy={58} rx={34 * sujeira} ry={16 * sujeira} fill="#8a5a32" opacity={0.95} />
      <ellipse cx={108} cy={50} rx={22 * sujeira} ry={12 * sujeira} fill="#6b4423" />
      {folhas.map((f, i) => (
        <ellipse
          key={i}
          cx={f.cx}
          cy={f.cy + (1 - sujeira) * 30}
          rx={f.rx}
          ry={f.ry}
          fill={i % 2 ? "#3f7d4e" : "#2f6b3a"}
          opacity={sujeira}
          transform={`rotate(${f.rot} ${f.cx} ${f.cy})`}
        />
      ))}
      <path
        d="M78 8c16 6 22 18 18 28-6 4-16 2-22-6 8 2 14-2 16-8-8 6-18 6-24 0 6-4 10-10 12-14z"
        fill="#e8eef2"
        opacity={sujeira}
        transform="translate(18 6)"
      />
    </g>
  );
}

export function Problema() {
  const frame = useCurrentFrame();
  const agua = interpolate(frame, [24, 210], [0.08, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sujeira = interpolate(frame, [10, 140], [0.15, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const onda = Math.sin(frame / 6) * 6;
  const texto = entra(frame, 8, 18);
  const legenda = entra(frame, 36, 18);

  return (
    <AbsoluteFill style={{ background: COR.fundo, fontFamily: FONTE }}>
      <Chuva densidade={42} />
      <div
        style={{
          position: "absolute",
          left: 72,
          top: 110,
          width: 700,
          opacity: texto.opacity,
          transform: `translateY(${texto.y}px)`,
        }}
      >
        <div
          style={{
            color: COR.atencao,
            fontWeight: 800,
            letterSpacing: 1.4,
            fontSize: 22,
            textTransform: "uppercase",
          }}
        >
          O problema na rua
        </div>
        <h2
          style={{
            margin: "16px 0 0",
            color: COR.texto,
            fontSize: 58,
            lineHeight: 1.08,
            fontWeight: 800,
          }}
        >
          A rua alaga e a água para na porta do comércio.
        </h2>
      </div>
      <p
        style={{
          position: "absolute",
          left: 72,
          top: 390,
          width: 640,
          margin: 0,
          color: COR.textoMudo,
          fontSize: 30,
          lineHeight: 1.35,
          fontWeight: 600,
          opacity: legenda.opacity,
          transform: `translateY(${legenda.y}px)`,
        }}
      >
        Bocas de lobo cheias de terra, entulho e lixo. O alerta chega quando a água já tomou a rua.
      </p>

      <svg
        viewBox="0 0 860 640"
        style={{
          position: "absolute",
          right: 36,
          top: 150,
          width: 980,
          height: 730,
        }}
      >
        <rect x={40} y={40} width={250} height={250} fill="#0e4a68" />
        <rect x={310} y={70} width={200} height={220} fill="#0b3a53" />
        <rect x={530} y={20} width={280} height={270} fill="#124b68" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect
            key={i}
            x={58 + (i % 4) * 56}
            y={58 + Math.floor(i / 4) * 48}
            width={28}
            height={22}
            fill={COR.aguaClara}
            opacity={0.35}
          />
        ))}
        <rect x={560} y={150} width={220} height={140} fill="#efe6d6" />
        <path d="M548 150h244l-16-28H564z" fill={COR.critico} />
        <rect x={630} y={190} width={78} height={100} fill="#c4a574" />
        <rect x={654} y={214} width={30} height={40} rx={15} fill="#8fd3f4" opacity={0.7} />
        <text x={600} y={132} fill="#422006" fontSize={22} fontWeight={700} fontFamily="Segoe UI, Arial">
          Comércio
        </text>

        <path d="M0 310 L860 290 L860 640 L0 640 Z" fill="#24303a" />
        <path d="M0 430 L860 400 L860 470 L0 500 Z" fill="#3d4c57" />

        <g opacity={0.92}>
          <path
            d={`M0 ${520 - agua * 150 + onda} L860 ${500 - agua * 150} L860 640 L0 640 Z`}
            fill={COR.agua}
            opacity={0.78}
          />
          <path
            d={`M0 ${534 - agua * 150 + onda} Q 200 ${518 - agua * 150} 430 ${530 - agua * 150} T 860 ${512 - agua * 150} L860 640 L0 640 Z`}
            fill={COR.aguaClara}
            opacity={0.28}
          />
        </g>

        <Boca x={150} sujeira={sujeira} />
        <Boca x={520} sujeira={Math.min(1, sujeira * 1.05)} />

        <rect
          x={630}
          y={290 - agua * 70}
          width={78}
          height={agua * 78}
          fill={COR.agua}
          opacity={0.65}
        />
      </svg>
    </AbsoluteFill>
  );
}
