'use client';

import { CircleAlert, Route, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RespostaPontos, ResultadoRota } from '@/lib/tipos';
import { NumeroAnimado } from './painel/NumeroAnimado';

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
          <div className="contador-topo">
            <span className="contador-icone" aria-hidden="true">
              <ShieldAlert />
            </span>
            <div>
              <div className="contador-label">Críticos</div>
              <div className="contador-sub">Prioridade máxima antes da chuva</div>
            </div>
          </div>
          <NumeroAnimado
            valor={criticos}
            className="contador-valor"
            testId="contador-criticos"
          />
        </div>

        <div className="contador-card contador-card-cobertos">
          <div className="contador-topo">
            <span className="contador-icone" aria-hidden="true">
              <Route />
            </span>
            <div>
              <div className="contador-label">Cobertos</div>
              <div className="contador-sub">
                {equipes} {equipes === 1 ? 'equipe' : 'equipes'} · {totalNaRota}/
                {resultadoRota.capacidade} na rota
              </div>
            </div>
          </div>
          <NumeroAnimado
            valor={cobertosCriticos}
            className="contador-valor"
            testId="contador-cobertos"
          />
        </div>

        <div
          className={`contador-card contador-card-descobertos${
            descobertos === 0 ? ' zerado' : ''
          }`}
        >
          <div className="contador-topo">
            <span className="contador-icone" aria-hidden="true">
              {descobertos === 0 ? <ShieldCheck /> : <CircleAlert />}
            </span>
            <div>
              <div className="contador-label">Descobertos</div>
              <div className="contador-sub">
                {descobertos === 0
                  ? 'Todos os críticos cobertos'
                  : 'Críticos fora da capacidade'}
              </div>
            </div>
          </div>
          <NumeroAnimado
            valor={descobertos}
            className="contador-valor"
            testId="contador-descobertos"
          />
        </div>
      </div>

      <div className="contadores-secundarios">
        <div className="pill-status" title="Pontos em atenção">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-atencao)' }}
          />
          <span>Atenção</span>
          <NumeroAnimado valor={contadores.atencao} className="pill-valor" />
        </div>

        <div className="pill-status" title="Pontos controlados">
          <span
            className="pill-dot"
            style={{ background: 'var(--cor-controlado)' }}
          />
          <span>Controlados</span>
          <NumeroAnimado valor={contadores.controlados} className="pill-valor" />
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
          <NumeroAnimado valor={contadores.reparo} className="pill-valor" />
        </div>
      </div>
    </section>
  );
}
