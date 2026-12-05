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

const HEX_COR: Record<Cor, string> = {
  critico: '#d93025',
  atencao: '#e37400',
  controlado: '#188038',
  reparo: '#9334e6',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span className={`badge-cor ${avaliacao.cor}`}>
              {LABEL_COR[avaliacao.cor]}
            </span>
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
              }}
            >
              Ponto #{ponto.id}
            </span>
          </div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 500, lineHeight: 1.3 }}>
            {ponto.nome}
          </h2>
          <p
            style={{
              fontSize: '0.86rem',
              color: 'var(--text-secondary)',
              marginTop: 2,
            }}
          >
            {ponto.rua}
          </p>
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
            Crítico descoberto — fora da capacidade atual das equipes.
            Adicionar +1 equipe ajuda a cobrir este ponto antes da chuva.
          </div>
        )}

        {alocacao && (
          <div className="alerta-box alerta-coberto">
            Na rota preventiva: Equipe {alocacao.equipe}, parada #
            {alocacao.ordem}
          </div>
        )}

        {ponto.verificar && (
          <div className="alerta-box alerta-verificar">
            Para verificação — há relato de rua alagada a até 100 m nas
            últimas 48 h.
          </div>
        )}

        {/* Nota 0–100 */}
        <div className="nota-box">
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div className="meta-label">Índice de urgência</div>
              <div
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  marginTop: 2,
                }}
              >
                Escala 0 a 100
              </div>
            </div>
            <div
              className="nota-numero"
              style={{ color: HEX_COR[avaliacao.cor] }}
            >
              {avaliacao.nota}
            </div>
          </div>

          <div className="nota-barra">
            <div
              className="nota-barra-fill"
              style={{
                width: `${Math.min(100, avaliacao.nota)}%`,
                background: HEX_COR[avaliacao.cor],
              }}
            />
          </div>

          <div className="partes-grid">
            <div className="parte-item">
              <span>Chuva</span>
              <strong>+{avaliacao.partes.chuva}</strong>
            </div>
            <div className="parte-item">
              <span>Histórico</span>
              <strong>+{avaliacao.partes.historico}</strong>
            </div>
            <div className="parte-item">
              <span>Estado atual</span>
              <strong>+{avaliacao.partes.estado}</strong>
            </div>
            <div className="parte-item">
              <span>Tempo / Maré</span>
              <strong>+{avaliacao.partes.tempoMare}</strong>
            </div>
          </div>
        </div>

        {/* Explicação linha a linha */}
        <div>
          <div className="secao-titulo" style={{ marginBottom: 8 }}>
            <span>Por que esta nota?</span>
          </div>
          <ul className="explicacao-lista">
            {avaliacao.explicacao.map((linha, idx) => (
              <li key={idx}>{linha}</li>
            ))}
          </ul>
        </div>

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
                  fontWeight: 700,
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
              {ponto.pontoBaixo ? 'Sim (sensível à maré)' : 'Não'}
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
                background: 'var(--superficie-sutil)',
                border: '1px dashed var(--border-color)',
                borderRadius: 10,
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
