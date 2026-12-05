'use client';

import { motion, useReducedMotion } from 'motion/react';
import { CircleAlert, Route, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RespostaPontos, ResultadoRota } from '@/lib/tipos';
import { NumeroAnimado } from './painel/NumeroAnimado';

interface ContadoresProps {
  contadores: RespostaPontos['contadores'];
  resultadoRota: ResultadoRota;
  equipes: number;
}

const entrada = {
  oculto: { opacity: 0, y: 10 },
  visivel: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.05 * i, duration: 0.4, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

export function Contadores({
  contadores,
  resultadoRota,
  equipes,
}: ContadoresProps) {
  const reduzir = useReducedMotion();
  const criticos = contadores.criticos;
  const descobertos = resultadoRota.descobertos.length;
  const cobertosCriticos = Math.max(0, criticos - descobertos);
  const totalNaRota = resultadoRota.rotas.reduce(
    (acc, r) => acc + r.itens.length,
    0
  );
  const hover = reduzir ? undefined : { y: -3 };

  return (
    <section className="contadores-bar" aria-label="Resumo operacional">
      <div className="contadores-principais">
        <motion.div
          className="contador-card contador-card-criticos"
          variants={entrada}
          initial="oculto"
          animate="visivel"
          custom={0}
          whileHover={hover}
        >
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
        </motion.div>

        <motion.div
          className="contador-card contador-card-cobertos"
          variants={entrada}
          initial="oculto"
          animate="visivel"
          custom={1}
          whileHover={hover}
        >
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
        </motion.div>

        <motion.div
          className={`contador-card contador-card-descobertos${
            descobertos === 0 ? ' zerado' : ''
          }`}
          variants={entrada}
          initial="oculto"
          animate="visivel"
          custom={2}
          whileHover={hover}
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
          {/* Pulso quando o número muda: chama o olho para o que ficou de fora */}
          <motion.span
            key={descobertos}
            initial={reduzir ? false : { scale: 1.18 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 14 }}
            style={{ display: 'inline-block' }}
          >
            <NumeroAnimado
              valor={descobertos}
              className="contador-valor"
              testId="contador-descobertos"
            />
          </motion.span>
        </motion.div>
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
