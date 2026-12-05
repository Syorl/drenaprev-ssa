'use client';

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
}: ContadoresProps) {
  const criticos = contadores.criticos;
  const descobertos = resultadoRota.descobertos.length;
  const cobertosCriticos = Math.max(0, criticos - descobertos);

  return (
    <section className="contadores-bar" aria-label="Resumo operacional">
      <p className="contador-linha">
        <NumeroAnimado
          valor={criticos}
          className="contador-valor critico"
          testId="contador-criticos"
        />
        <span>críticos</span>
      </p>
      <p className="contador-linha">
        <NumeroAnimado
          valor={cobertosCriticos}
          className="contador-valor"
          testId="contador-cobertos"
        />
        <span>cobertos</span>
      </p>
      <p className="contador-linha">
        <NumeroAnimado
          valor={descobertos}
          className={`contador-valor${descobertos === 0 ? ' zerado' : ' critico'}`}
          testId="contador-descobertos"
        />
        <span>descobertos</span>
      </p>
    </section>
  );
}
