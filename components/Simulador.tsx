'use client';

import type {
  PontoAvaliado,
  RespostaPrevisao,
  ResultadoRota,
} from '@/lib/tipos';

const CORES_EQUIPE = [
  'var(--cor-equipe-1)',
  'var(--cor-equipe-2)',
  'var(--cor-equipe-3)',
];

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
  calculandoCobertura: boolean;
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
  calculandoCobertura,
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
          <span>Chuva em 24h</span>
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
            ? 'Consultando previsão de hoje…'
            : previsao && previsao.mm !== null
              ? `Usar previsão: ${Math.round(previsao.mm)} mm, ${formatarHora(previsao.geradaEm)}`
              : 'Previsão indisponível'}
        </button>

        <label className="toggle-mare">
          <span>Maré alta</span>
          <input
            type="checkbox"
            checked={mareAlta}
            onChange={(e) => onMareAltaChange(e.target.checked)}
          />
        </label>
        <p className="mare-nota">Soma +5 pontos nas áreas baixas da Calçada</p>
      </div>

      {/* Equipes */}
      <div className="secao-card">
        <div className="secao-titulo">
          <span>Equipes</span>
          <span>Capacidade: {resultadoRota.capacidade} pts</span>
        </div>

        <div className="equipes-selector" role="group" aria-label="Equipes em campo">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              className={`btn-equipe${equipes === n ? ' ativo' : ''}`}
              aria-pressed={equipes === n}
              onClick={() => onEquipesChange(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Curva de equipes em tabela */}
      <div className="bloco-mais-equipe">
        <div className="secao-titulo">
          <span>Cobertura por equipes</span>
        </div>

        {calculandoCobertura ? (
          <p className="estado-calculando" role="status" aria-live="polite">
            Calculando cobertura…
          </p>
        ) : (
          <>
            <div className="mais-equipe-destaque">
              {ganhoMaisUma > 0 ? (
                <>
                  Com {equipes + 1} equipes, cobre mais {ganhoMaisUma}{' '}
                  {ganhoMaisUma === 1 ? 'crítico' : 'críticos'}
                  {curvaProxima && curvaProxima.descobertos === 0
                    ? ', zerando descobertos.'
                    : curvaProxima
                      ? `, restando ${curvaProxima.descobertos}.`
                      : '.'}
                </>
              ) : resultadoRota.descobertos.length === 0 ? (
                'Todos os pontos críticos já estão cobertos neste cenário.'
              ) : (
                'Selecione uma linha abaixo para comparar a cobertura.'
              )}
            </div>

            <table className="curva-tabela" aria-label="Cobertura por número de equipes">
              <thead>
                <tr>
                  <th scope="col">Equipes</th>
                  <th scope="col" className="num">Cobertos</th>
                  <th scope="col" className="num">Descobertos</th>
                </tr>
              </thead>
              <tbody>
                {resultadoRota.curva.slice(0, 3).map((item) => {
                  const eAtual = item.equipes === equipes;
                  return (
                    <tr
                      key={item.equipes}
                      className={eAtual ? 'atual' : undefined}
                      onClick={() => onEquipesChange(item.equipes)}
                    >
                      <td>
                        <button
                          type="button"
                          className="curva-row-btn"
                          aria-pressed={eAtual}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEquipesChange(item.equipes);
                          }}
                        >
                          {item.equipes} {item.equipes === 1 ? 'equipe' : 'equipes'}
                        </button>
                      </td>
                      <td className="num">{item.cobertos}</td>
                      <td
                        className={`num ${
                          item.descobertos > 0 ? 'curva-num-desc' : 'curva-num-ok'
                        }`}
                      >
                        {item.descobertos}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* Críticos descobertos */}
      <div className="secao-card">
        <div className="secao-titulo">
          <span>Críticos descobertos</span>
          {!calculandoCobertura && <span>{pontosDescobertos.length}</span>}
        </div>

        {calculandoCobertura ? (
          <p className="estado-calculando">Calculando cobertura…</p>
        ) : pontosDescobertos.length === 0 ? (
          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--cor-controlado-texto)',
              fontWeight: 500,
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
                      fontWeight: 600,
                      color:
                        pontoSelecionadoId === p.id
                          ? 'var(--nav-ativa-texto)'
                          : 'var(--cor-critico-texto)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.nome}
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color:
                        pontoSelecionadoId === p.id
                          ? 'var(--nav-ativa-texto)'
                          : 'var(--text-secondary)',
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
                  style={{ color: 'var(--cor-critico)' }}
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
          <span>Rota preventiva sugerida</span>
          <button
            type="button"
            className="btn-atalho"
            onClick={onToggleMostrarRotas}
            style={{ padding: '4px 8px', fontSize: '0.75rem' }}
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
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: corLinha,
                      display: 'inline-block',
                    }}
                  />
                  Equipe {rota.equipe}
                </span>
                <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>
                  {rota.itens.length} paradas
                </span>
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
                    const selecionado = pontoSelecionadoId === p.id;
                    return (
                      <button
                        key={item.pontoId}
                        type="button"
                        className={`item-ponto-btn${
                          selecionado ? ' selecionado' : ''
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
                                fontWeight: 600,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {p.nome}
                            </div>
                            <div
                              style={{
                                fontSize: '0.75rem',
                                color: selecionado
                                  ? 'var(--nav-ativa-texto)'
                                  : 'var(--text-muted)',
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
