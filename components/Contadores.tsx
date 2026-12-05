'use client';

import type { RespostaPontos, ResultadoRota } from '@/lib/tipos';

interface ContadoresProps {
  contadores: RespostaPontos['contadores'];
  resultadoRota: ResultadoRota;
  equipes: number;
}

export function Contadores({
  contadores,
  resultadoRota,
  equipes,
}: ContadoresProps) {
  const criticos = contadores.criticos;
  const descobertos = resultadoRota.descobertos.length;
  const cobertosCriticos = Math.max(0, criticos - descobertos);
  const totalNaRota = resultadoRota.rotas.reduce(
    (acc, r) => acc + r.itens.length,
    0
  );

  return (
    <section className="contadores-bar" aria-label="Resumo operacional">
      <div className="contadores-principais">
        <div className="contador-card contador-card-criticos">
          <div>
            <div className="contador-label">Críticos</div>
            <div className="contador-sub">Prioridade máxima antes da chuva</div>
          </div>
          <div className="contador-valor" data-testid="contador-criticos">
            {criticos}
          </div>
        </div>

        <div className="contador-card contador-card-cobertos">
          <div>
            <div className="contador-label">Cobertos</div>
            <div className="contador-sub">
              {equipes} {equipes === 1 ? 'equipe' : 'equipes'} · {totalNaRota}/
              {resultadoRota.capacidade} na rota
            </div>
          </div>
          <div className="contador-valor" data-testid="contador-cobertos">
            {cobertosCriticos}
          </div>
        </div>

        <div
          className={`contador-card contador-card-descobertos${
            descobertos === 0 ? ' zerado' : ''
          }`}
        >
          <div>
            <div className="contador-label">Descobertos</div>
            <div className="contador-sub">
              {descobertos === 0
                ? 'Todos os críticos cobertos'
                : 'Críticos fora da capacidade'}
            </div>
          </div>
          <div className="contador-valor" data-testid="contador-descobertos">
            {descobertos}
          </div>
        </div>
      </div>

      <div className="contadores-secundarios">
        <div className="pill-status" title="Pontos em atenção">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-atencao)' }}
          />
          <span>Atenção</span>
          <span className="pill-valor">{contadores.atencao}</span>
        </div>

        <div className="pill-status" title="Pontos controlados">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-controlado)' }}
          />
          <span>Controlados</span>
          <span className="pill-valor">{contadores.controlados}</span>
        </div>

        <div
          className="pill-status"
          title="Reparo estrutural — fora da rota de limpeza"
        >
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-reparo)' }}
          />
          <span>Reparo</span>
          <span className="pill-valor">{contadores.reparo}</span>
        </div>
      </div>
    </section>
  );
}
