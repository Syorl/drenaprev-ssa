'use client';

import { CloudRain, MapPinOff, Route, UserPlus, Users } from 'lucide-react';
import type {
  PontoAvaliado,
  RespostaPrevisao,
  ResultadoRota,
} from '@/lib/tipos';

const CORES_EQUIPE = ['#2563eb', '#0d9488', '#4f46e5'];

interface SimuladorProps {
  chuva: number;
  onChuvaChange: (mm: number) => void;
  mareAlta: boolean;
  onMareAltaChange: (v: boolean) => void;
  equipes: number;
  onEquipesChange: (eq: number) => void;
  previsao: RespostaPrevisao | null;
  carregandoPrevisao: boolean;
  onUsarPrevisao: () => void;
  pontos: PontoAvaliado[];
  resultadoRota: ResultadoRota;
  pontoSelecionadoId: number | null;
  onSelecionarPonto: (id: number) => void;
  mostrarRotas: boolean;
  onToggleMostrarRotas: () => void;
}

function formatarHora(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
}

export function Simulador({
  chuva,
  onChuvaChange,
  mareAlta,
  onMareAltaChange,
  equipes,
  onEquipesChange,
  previsao,
  carregandoPrevisao,
  onUsarPrevisao,
  pontos,
  resultadoRota,
  pontoSelecionadoId,
  onSelecionarPonto,
  mostrarRotas,
  onToggleMostrarRotas,
}: SimuladorProps) {
  const mapaPontos = new Map(pontos.map((p) => [p.id, p]));

  const curvaAtual = resultadoRota.curva.find((c) => c.equipes === equipes);
  const curvaProxima = resultadoRota.curva.find(
    (c) => c.equipes === equipes + 1
  );
  const ganhoMaisUma =
    curvaAtual && curvaProxima
      ? Math.max(0, curvaProxima.cobertos - curvaAtual.cobertos)
      : 0;

  const pontosDescobertos = resultadoRota.descobertos
    .map((id) => mapaPontos.get(id))
    .filter((p): p is PontoAvaliado => Boolean(p));

  return (
    <aside className="simulador-sidebar" aria-label="Simulador de cenário">
      {/* Chuva + Previsão */}
      <div className="secao-card">
        <div className="secao-titulo">
          <span className="secao-titulo-icone">
            <CloudRain aria-hidden="true" />
            Chuva prevista (24h)
          </span>
          <span className="chuva-valor-grande">{chuva} mm</span>
        </div>

        <input
          type="range"
          min={0}
          max={80}
          step={1}
          value={chuva}
          onChange={(e) => onChuvaChange(Number(e.target.value))}
          className="slider-chuva"
          aria-label="Volume de chuva em milímetros nas próximas 24 horas"
        />

        <div className="chuva-atalhos">
          {[0, 20, 40, 60].map((v) => (
            <button
              key={v}
              type="button"
              className={`btn-atalho${chuva === v ? ' ativo' : ''}`}
              onClick={() => onChuvaChange(v)}
            >
              {v} mm
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn-previsao"
          onClick={onUsarPrevisao}
          disabled={carregandoPrevisao || !previsao || previsao.mm === null}
        >
          {carregandoPrevisao
            ? 'Consultando previsão de hoje...'
            : previsao && previsao.mm !== null
              ? `Usar previsão de hoje (${Math.round(previsao.mm)} mm, ${formatarHora(previsao.geradaEm)})`
              : 'Previsão indisponível — ajuste o slider'}
        </button>

        <label className={`toggle-mare${mareAlta ? ' ativo' : ''}`}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>Maré alta</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Soma +5 pontos nas áreas baixas da Calçada
            </div>
          </div>
          <input
            type="checkbox"
            checked={mareAlta}
            onChange={(e) => onMareAltaChange(e.target.checked)}
          />
        </label>
      </div>

      {/* Equipes */}
      <div className="secao-card">
        <div className="secao-titulo">
          <span className="secao-titulo-icone">
            <Users aria-hidden="true" />
            Equipes em campo
          </span>
          <span>Capacidade: {resultadoRota.capacidade} pts</span>
        </div>

        <div className="equipes-selector">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              className={`btn-equipe${equipes === n ? ' ativo' : ''}`}
              onClick={() => onEquipesChange(n)}
            >
              {n} {n === 1 ? 'equipe' : 'equipes'}
              <span>{n * 12} pontos</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bloco +1 equipe */}
      <div className="bloco-mais-equipe">
        <div className="secao-titulo secao-titulo-destaque">
          <span className="secao-titulo-icone">
            <UserPlus aria-hidden="true" />
            Impacto de reforço (+1 equipe)
          </span>
        </div>

        <div className="mais-equipe-destaque">
          {ganhoMaisUma > 0 ? (
            <>
              +1 equipe → cobre +{ganhoMaisUma}{' '}
              {ganhoMaisUma === 1 ? 'crítico' : 'críticos'}
              {curvaProxima && curvaProxima.descobertos === 0
                ? ' (zera descobertos)'
                : curvaProxima
                  ? ` (restam ${curvaProxima.descobertos})`
                  : ''}
            </>
          ) : resultadoRota.descobertos.length === 0 ? (
            'Todos os pontos críticos já estão cobertos neste cenário.'
          ) : (
            'Ajuste o número de equipes para comparar a cobertura.'
          )}
        </div>

        {equipes < 3 && (
          <button
            type="button"
            className="btn-mais-equipe"
            onClick={() => onEquipesChange(equipes + 1)}
          >
            +1 equipe (simular {equipes + 1} equipes
            {ganhoMaisUma > 0 ? ` · +${ganhoMaisUma} críticos` : ''})
          </button>
        )}

        <div className="curva-lista">
          {resultadoRota.curva.slice(0, 3).map((item) => {
            const eAtual = item.equipes === equipes;
            return (
              <button
                key={item.equipes}
                type="button"
                className={`curva-linha${eAtual ? ' atual' : ''}`}
                onClick={() => onEquipesChange(item.equipes)}
              >
                <span>
                  {item.equipes} {item.equipes === 1 ? 'equipe' : 'equipes'} →{' '}
                  {item.cobertos} cobertos
                </span>
                <span
                  className={
                    item.descobertos > 0 ? 'curva-badge-desc' : 'curva-badge-ok'
                  }
                >
                  {item.descobertos > 0
                    ? `${item.descobertos} descobertos`
                    : '0 descobertos'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Críticos descobertos */}
      <div className="secao-card">
        <div className="secao-titulo">
          <span
            className="secao-titulo-icone"
            style={{ color: 'var(--cor-critico-texto)' }}
          >
            <MapPinOff aria-hidden="true" />
            Críticos descobertos ({pontosDescobertos.length})
          </span>
        </div>

        {pontosDescobertos.length === 0 ? (
          <p
            style={{
              fontSize: '0.88rem',
              color: 'var(--cor-controlado-texto)',
              fontWeight: 700,
            }}
          >
            Nenhum ponto crítico fica de fora com {equipes}{' '}
            {equipes === 1 ? 'equipe' : 'equipes'}.
          </p>
        ) : (
          <div className="lista-pontos-compacta">
            {pontosDescobertos.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`item-ponto-btn descoberto${
                  pontoSelecionadoId === p.id ? ' selecionado' : ''
                }`}
                onClick={() => onSelecionarPonto(p.id)}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 800,
                      color: 'var(--cor-critico-texto)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.nome}
                  </div>
                  <div
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.rua}
                  </div>
                </div>
                <span
                  className="item-ponto-nota"
                  style={{ background: '#dc2626', color: '#ffffff' }}
                >
                  {p.avaliacao.nota}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Rotas por equipe */}
      <div className="secao-card">
        <div className="secao-titulo">
          <span className="secao-titulo-icone">
            <Route aria-hidden="true" />
            Rota preventiva sugerida
          </span>
          <button
            type="button"
            className="btn-atalho"
            onClick={onToggleMostrarRotas}
            style={{ padding: '4px 8px', fontSize: '0.74rem' }}
          >
            {mostrarRotas ? 'Ocultar linhas' : 'Mostrar linhas'}
          </button>
        </div>

        {resultadoRota.rotas.map((rota) => {
          const corLinha =
            CORES_EQUIPE[(rota.equipe - 1) % CORES_EQUIPE.length];
          return (
            <div
              key={rota.equipe}
              style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              <div
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: corLinha,
                    display: 'inline-block',
                  }}
                />
                Equipe {rota.equipe} ({rota.itens.length} paradas)
              </div>

              {rota.itens.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Sem pontos críticos ou de atenção pendentes.
                </div>
              ) : (
                <div className="lista-pontos-compacta">
                  {rota.itens.map((item) => {
                    const p = mapaPontos.get(item.pontoId);
                    if (!p) return null;
                    return (
                      <button
                        key={item.pontoId}
                        type="button"
                        className={`item-ponto-btn${
                          pontoSelecionadoId === p.id ? ' selecionado' : ''
                        }`}
                        onClick={() => onSelecionarPonto(p.id)}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            minWidth: 0,
                          }}
                        >
                          <span
                            className="item-ponto-ordem"
                            style={{ background: corLinha }}
                          >
                            {item.ordem}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 700,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {p.nome}
                            </div>
                            <div
                              style={{
                                fontSize: '0.74rem',
                                color: 'var(--text-muted)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {p.rua}
                            </div>
                          </div>
                        </div>
                        <span className="item-ponto-nota">{item.nota}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
