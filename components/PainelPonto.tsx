'use client';

import { motion } from 'motion/react';
import { X } from 'lucide-react';

import type { Cor, Historico, PontoAvaliado, ResultadoRota } from '@/lib/tipos';

interface PainelPontoProps {
  ponto: PontoAvaliado;
  resultadoRota: ResultadoRota;
  agora: string;
  onFechar: () => void;
  /** Dentro do diálogo: ocupa o cartão, sem a coluna lateral do mapa. */
  emDialogo?: boolean;
}

const LABEL_COR: Record<Cor, string> = {
  critico: 'Crítico',
  atencao: 'Atenção',
  controlado: 'Controlado',
  reparo: 'Reparo estrutural',
};

const COR_TOKEN: Record<Cor, string> = {
  critico: 'var(--cor-critico-texto)',
  atencao: 'var(--cor-atencao-texto)',
  controlado: 'var(--cor-controlado-texto)',
  reparo: 'var(--cor-reparo-texto)',
};

const LABEL_HISTORICO: Record<Historico, string> = {
  sem: 'Sem registro',
  eventual: 'Eventual',
  recorrente: 'Recorrente',
  cronico: 'Crônico',
};

function formatarData(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function diasDesde(isoAntiga: string, isoAgora: string): number {
  const diff = new Date(isoAgora).getTime() - new Date(isoAntiga).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export function PainelPonto({
  ponto,
  resultadoRota,
  agora,
  onFechar,
  emDialogo = false,
}: PainelPontoProps) {
  const estaDescoberto = resultadoRota.descobertos.includes(ponto.id);
  let alocacao: { equipe: number; ordem: number } | null = null;
  for (const r of resultadoRota.rotas) {
    const item = r.itens.find((i) => i.pontoId === ponto.id);
    if (item) {
      alocacao = { equipe: r.equipe, ordem: item.ordem };
      break;
    }
  }

  const diasSemLimpeza = diasDesde(ponto.ultimaLimpeza, agora);
  const { avaliacao } = ponto;

  // Caso a API futuramente anexe fotosAprovadas no objeto do ponto
  const fotosAprovadas =
    (ponto as PontoAvaliado & { fotosAprovadas?: number[] }).fotosAprovadas ??
    [];

  return (
    <motion.aside
      className={`painel-ponto${emDialogo ? ' em-dialogo' : ''}`}
      aria-label={`Detalhes do ponto ${ponto.nome}`}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <div className="painel-ponto-header">
        <div>
          <p className="ponto-rua">{ponto.rua}</p>
          <h2 className="ponto-nome">{ponto.nome}</h2>
        </div>

        <button
          type="button"
          className="btn-fechar"
          onClick={onFechar}
          aria-label="Fechar painel do ponto"
        >
          <X aria-hidden="true" />
        </button>
      </div>

      <div className="painel-ponto-body">
        {estaDescoberto && (
          <div className="alerta-box alerta-descoberto">
            Crítico descoberto, fora da capacidade atual das equipes.
            Adicionar mais 1 equipe ajuda a cobrir este ponto antes da chuva.
          </div>
        )}

        {alocacao && (
          <div className="alerta-box alerta-coberto">
            Na rota preventiva: Equipe {alocacao.equipe}, parada{' '}
            {alocacao.ordem}
          </div>
        )}

        {ponto.verificar && (
          <div className="alerta-box alerta-verificar">
            Para verificação: há relato de rua alagada a até 100 m nas
            últimas 48 h.
          </div>
        )}

        <div className="nota-box">
          <div
            className="nota-numero"
            style={{ color: COR_TOKEN[avaliacao.cor] }}
          >
            {avaliacao.nota}
          </div>
          <p className="ponto-status">
            {LABEL_COR[avaliacao.cor]}. Escala 0 a 100
          </p>
          <dl className="fatores-lista">
            <div>
              <dt>Chuva</dt>
              <dd>+{avaliacao.partes.chuva}</dd>
            </div>
            <div>
              <dt>Histórico</dt>
              <dd>+{avaliacao.partes.historico}</dd>
            </div>
            <div>
              <dt>Estado atual</dt>
              <dd>+{avaliacao.partes.estado}</dd>
            </div>
            <div>
              <dt>Tempo / Maré</dt>
              <dd>+{avaliacao.partes.tempoMare}</dd>
            </div>
          </dl>
        </div>

        {avaliacao.explicacao.some((linha) => !/:\s*\+\d+\s*$/.test(linha)) && (
          <ul className="explicacao-lista">
            {avaliacao.explicacao
              .filter((linha) => !/:\s*\+\d+\s*$/.test(linha))
              .map((linha) => (
                <li key={linha}>{linha}</li>
              ))}
          </ul>
        )}

        {/* Metadados */}
        <div className="meta-grid">
          <div className="meta-card">
            <div className="meta-label">Histórico</div>
            <div className="meta-valor">{LABEL_HISTORICO[ponto.historico]}</div>
          </div>

          <div className="meta-card">
            <div className="meta-label">Última limpeza</div>
            <div className="meta-valor">
              {formatarData(ponto.ultimaLimpeza)}
              <div
                style={{
                  fontSize: '0.75rem',
                  color: avaliacao.limpoRecente
                    ? 'var(--cor-controlado-texto)'
                    : diasSemLimpeza > 30
                      ? 'var(--cor-critico-texto)'
                      : 'var(--text-muted)',
                  fontWeight: 500,
                }}
              >
                há {diasSemLimpeza} {diasSemLimpeza === 1 ? 'dia' : 'dias'}
                {avaliacao.limpoRecente ? ' (recente)' : ''}
              </div>
            </div>
          </div>

          <div className="meta-card">
            <div className="meta-label">Área baixa</div>
            <div className="meta-valor">
              {ponto.pontoBaixo ? 'Sim, sensível à maré' : 'Não'}
            </div>
          </div>

          <div className="meta-card">
            <div className="meta-label">Estrutura</div>
            <div className="meta-valor">
              {ponto.reparoEstrutural || avaliacao.cor === 'reparo'
                ? 'Requer reparo'
                : 'Normal'}
            </div>
          </div>
        </div>

        {/* Fotos aprovadas */}
        <div>
          <div className="secao-titulo" style={{ marginBottom: 8 }}>
            <span>Fotos aprovadas</span>
          </div>
          {fotosAprovadas.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 8,
              }}
            >
              {fotosAprovadas.map((fotoId) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={fotoId}
                  src={`/api/fotos/${fotoId}`}
                  alt={`Foto aprovada do ponto ${ponto.nome}`}
                  style={{
                    width: '100%',
                    height: 110,
                    objectFit: 'cover',
                    borderRadius: 8,
                    border: '1px solid var(--border-color)',
                  }}
                />
              ))}
            </div>
          ) : (
            <div
              style={{
                background: 'var(--bg-subtle)',
                border: '1px dashed var(--border-color)',
                borderRadius: 8,
                padding: 12,
                fontSize: '0.82rem',
                color: 'var(--text-muted)',
              }}
            >
              Nenhuma foto pública aprovada para este ponto. Fotos enviadas por
              moradores passam por validação antes de aparecer aqui.
            </div>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
