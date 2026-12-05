'use client';

/**
 * Painel recolhível "Pesos da nota" (RF04 — exclusivo do perfil gestor).
 *
 * COMO INTEGRAR NO PAINEL DO GESTOR (PainelGestor.tsx / Simulador.tsx):
 *
 * 1. Mantenha o estado dos pesos no painel do gestor:
 *      const [pesos, setPesos] = useState<Pesos>(PESOS_PADRAO);
 *
 * 2. Monte o componente apenas para o gestor (ex.: dentro da coluna esquerda
 *    `.folha-simulador` ou ao final de `Simulador.tsx`):
 *      <PesosNota visivel={ehGestor} onChange={setPesos} />
 *    (Também funciona condicionalmente: `{ehGestor && <PesosNota onChange={setPesos} />}`.)
 *    O componente persiste os ajustes no `localStorage` e dispara `onChange(pesos)`
 *    tanto ao carregar um ajuste salvo quanto a cada alteração ou ao restaurar o padrão.
 *
 * 3. Repasse `pesos` nas chamadas de API do gestor (incluindo `pesos` nas
 *    dependências do `useEffect` que carrega o cenário):
 *    - `GET /api/pontos`:
 *        const qPesos = pesosSaoPadrao(pesos) ? '' : `&pesos=${serializarPesosQuery(pesos)}`;
 *        fetch(`/api/pontos?chuva=${chuva}&mare=${mareAlta ? 1 : 0}${qPesos}`, { cache: 'no-store' });
 *    - `GET /api/indicadores`:
 *        fetch(`/api/indicadores?chuva=${chuva}&mare=${mareAlta ? 1 : 0}${qPesos}`, { cache: 'no-store' });
 *    - `POST /api/rotas`:
 *        fetch('/api/rotas', {
 *          method: 'POST',
 *          headers: { 'Content-Type': 'application/json' },
 *          body: JSON.stringify({
 *            chuva,
 *            mare: mareAlta,
 *            equipes,
 *            ...(pesosSaoPadrao(pesos) ? {} : { pesos }),
 *          }),
 *        });
 *
 *    Obs.: enviar `pesos` sempre (ou só quando diferente do padrão) funciona nas
 *    rotas; omitir quando igual ao padrão mantém as URLs limpas no uso normal.
 */

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { PESOS_PADRAO } from '@/lib/indice';
import type { Pesos } from '@/lib/tipos';

export const STORAGE_KEY_PESOS = 'drenaprev:pesos-nota:v1';
const EVENTO_LOCAL = 'drenaprev:pesos-nota-atualizado';
const PESOS_PADRAO_JSON = JSON.stringify(PESOS_PADRAO);

export interface PesosNotaProps {
  /** Renderiza o painel apenas quando o usuário autenticado é gestor. */
  visivel?: boolean;
  /** Chamado sempre que os pesos mudam (carga inicial salva, ajuste ou restauração). */
  onChange: (pesos: Pesos) => void;
  /** Opcional: valor controlado pelo pai. */
  valor?: Pesos;
  /** Se o painel começa expandido (padrão: recolhido). */
  abertoInicial?: boolean;
}

function clonarPesos(p: Pesos): Pesos {
  return {
    chuva: [p.chuva[0], p.chuva[1], p.chuva[2]],
    historico: { ...p.historico },
    condicao: { ...p.condicao },
    confirmacao: p.confirmacao,
    tetoEstado: p.tetoEstado,
    semLimpeza: p.semLimpeza,
    mare: p.mare,
    limiteCritico: p.limiteCritico,
    limiteAtencao: p.limiteAtencao,
  };
}

function numeroValido(v: unknown, fallback: number, min = 0, max = 100): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, Math.round(v)));
}

function sanitizarPesos(bruto: unknown): Pesos {
  if (!bruto || typeof bruto !== 'object') return clonarPesos(PESOS_PADRAO);
  const obj = bruto as Record<string, unknown>;
  const chuvaBruta = Array.isArray(obj.chuva) ? obj.chuva : [];
  const hist = (obj.historico && typeof obj.historico === 'object'
    ? obj.historico
    : {}) as Record<string, unknown>;
  const cond = (obj.condicao && typeof obj.condicao === 'object'
    ? obj.condicao
    : {}) as Record<string, unknown>;

  return {
    chuva: [
      numeroValido(chuvaBruta[0], PESOS_PADRAO.chuva[0], 0, 100),
      numeroValido(chuvaBruta[1], PESOS_PADRAO.chuva[1], 0, 100),
      numeroValido(chuvaBruta[2], PESOS_PADRAO.chuva[2], 0, 100),
    ],
    historico: {
      sem: numeroValido(hist.sem, PESOS_PADRAO.historico.sem, 0, 100),
      eventual: numeroValido(hist.eventual, PESOS_PADRAO.historico.eventual, 0, 100),
      recorrente: numeroValido(hist.recorrente, PESOS_PADRAO.historico.recorrente, 0, 100),
      cronico: numeroValido(hist.cronico, PESOS_PADRAO.historico.cronico, 0, 100),
    },
    condicao: {
      areia_entulho: numeroValido(cond.areia_entulho, PESOS_PADRAO.condicao.areia_entulho, 0, 100),
      lixo: numeroValido(cond.lixo, PESOS_PADRAO.condicao.lixo, 0, 100),
      obstrucao_total: numeroValido(cond.obstrucao_total, PESOS_PADRAO.condicao.obstrucao_total, 0, 100),
    },
    confirmacao: numeroValido(obj.confirmacao, PESOS_PADRAO.confirmacao, 0, 50),
    tetoEstado: numeroValido(obj.tetoEstado, PESOS_PADRAO.tetoEstado, 0, 100),
    semLimpeza: numeroValido(obj.semLimpeza, PESOS_PADRAO.semLimpeza, 0, 50),
    mare: numeroValido(obj.mare, PESOS_PADRAO.mare, 0, 50),
    limiteCritico: numeroValido(obj.limiteCritico, PESOS_PADRAO.limiteCritico, 1, 100),
    limiteAtencao: numeroValido(obj.limiteAtencao, PESOS_PADRAO.limiteAtencao, 0, 100),
  };
}

export function pesosSaoPadrao(p: Pesos): boolean {
  return (
    p.chuva[0] === PESOS_PADRAO.chuva[0] &&
    p.chuva[1] === PESOS_PADRAO.chuva[1] &&
    p.chuva[2] === PESOS_PADRAO.chuva[2] &&
    p.historico.sem === PESOS_PADRAO.historico.sem &&
    p.historico.eventual === PESOS_PADRAO.historico.eventual &&
    p.historico.recorrente === PESOS_PADRAO.historico.recorrente &&
    p.historico.cronico === PESOS_PADRAO.historico.cronico &&
    p.condicao.areia_entulho === PESOS_PADRAO.condicao.areia_entulho &&
    p.condicao.lixo === PESOS_PADRAO.condicao.lixo &&
    p.condicao.obstrucao_total === PESOS_PADRAO.condicao.obstrucao_total &&
    p.confirmacao === PESOS_PADRAO.confirmacao &&
    p.tetoEstado === PESOS_PADRAO.tetoEstado &&
    p.semLimpeza === PESOS_PADRAO.semLimpeza &&
    p.mare === PESOS_PADRAO.mare &&
    p.limiteCritico === PESOS_PADRAO.limiteCritico &&
    p.limiteAtencao === PESOS_PADRAO.limiteAtencao
  );
}

/** Codifica os pesos no formato aceito por `?pesos=` em GET /api/pontos e /api/indicadores. */
export function serializarPesosQuery(pesos: Pesos): string {
  return encodeURIComponent(JSON.stringify(pesos));
}

function assinarStorage(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY_PESOS) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(EVENTO_LOCAL, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(EVENTO_LOCAL, callback);
  };
}

function lerSnapshotCliente(): string {
  if (typeof window === 'undefined') return PESOS_PADRAO_JSON;
  try {
    return window.localStorage.getItem(STORAGE_KEY_PESOS) ?? PESOS_PADRAO_JSON;
  } catch {
    return PESOS_PADRAO_JSON;
  }
}

function lerSnapshotServidor(): string {
  return PESOS_PADRAO_JSON;
}

function gravarStorage(pesos: Pesos) {
  if (typeof window === 'undefined') return;
  try {
    if (pesosSaoPadrao(pesos)) {
      window.localStorage.removeItem(STORAGE_KEY_PESOS);
    } else {
      window.localStorage.setItem(STORAGE_KEY_PESOS, JSON.stringify(pesos));
    }
    window.dispatchEvent(new Event(EVENTO_LOCAL));
  } catch {
    // Modo privado ou cota cheia: mantém operação em memória via onChange.
  }
}

interface CampoPesoProps {
  id: string;
  rotulo: string;
  valor: number;
  padrao: number;
  min: number;
  max: number;
  passo?: number;
  onAlterar: (valor: number) => void;
}

function CampoPeso({
  id,
  rotulo,
  valor,
  padrao,
  min,
  max,
  passo = 1,
  onAlterar,
}: CampoPesoProps) {
  const alterado = valor !== padrao;

  function lidarNumero(texto: string) {
    if (texto === '') return;
    const n = Number(texto);
    if (!Number.isFinite(n)) return;
    onAlterar(Math.max(min, Math.min(max, Math.round(n))));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <label
          htmlFor={id}
          style={{
            fontSize: '0.8125rem',
            color: alterado ? 'var(--marca-agua, #0b57d0)' : 'var(--text-primary, #1f1f1f)',
            fontWeight: alterado ? 500 : 400,
            lineHeight: 1.3,
          }}
        >
          {rotulo}
        </label>
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={passo}
          value={valor}
          onChange={(e) => lidarNumero(e.target.value)}
          style={{
            width: 58,
            height: 30,
            padding: '0 8px',
            borderRadius: 8,
            border: `1px solid ${alterado ? 'var(--marca-agua, #0b57d0)' : 'var(--border-color, #e0e3e7)'}`,
            background: 'var(--bg-surface, #ffffff)',
            color: 'var(--text-primary, #1f1f1f)',
            fontSize: '0.8125rem',
            fontWeight: 500,
            textAlign: 'right',
            fontVariantNumeric: 'tabular-nums',
            fontFamily: 'inherit',
          }}
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => onAlterar(Number(e.target.value))}
        aria-label={`${rotulo} (${valor} pontos)`}
        style={{
          width: '100%',
          height: 18,
          accentColor: 'var(--marca-agua, #0b57d0)',
          cursor: 'pointer',
        }}
      />
    </div>
  );
}

export function PesosNota({
  visivel = true,
  onChange,
  valor,
  abertoInicial = false,
}: PesosNotaProps) {
  const [aberto, setAberto] = useState<boolean>(abertoInicial);
  const baseId = useId();
  const conteudoId = `${baseId}-conteudo`;

  const snapshotRaw = useSyncExternalStore(
    assinarStorage,
    lerSnapshotCliente,
    lerSnapshotServidor
  );

  const pesosArmazenados = useMemo<Pesos>(() => {
    try {
      return sanitizarPesos(JSON.parse(snapshotRaw));
    } catch {
      return clonarPesos(PESOS_PADRAO);
    }
  }, [snapshotRaw]);

  const pesos = valor ?? pesosArmazenados;
  const ehPadrao = pesosSaoPadrao(pesos);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const ultimoNotificadoRef = useRef<string | null>(null);

  // Sincroniza pesos salvos no localStorage com o painel do gestor quando visível.
  useEffect(() => {
    if (!visivel || valor !== undefined) return;
    const atualJson = JSON.stringify(pesosArmazenados);
    if (ultimoNotificadoRef.current === atualJson) return;
    ultimoNotificadoRef.current = atualJson;
    if (!pesosSaoPadrao(pesosArmazenados)) {
      onChangeRef.current(clonarPesos(pesosArmazenados));
    }
  }, [visivel, valor, pesosArmazenados]);

  if (!visivel) return null;

  function aplicar(proximos: Pesos) {
    const limpos = sanitizarPesos(proximos);
    ultimoNotificadoRef.current = JSON.stringify(limpos);
    gravarStorage(limpos);
    onChange(limpos);
  }

  function atualizarChuva(indice: 0 | 1 | 2, novoValor: number) {
    const chuva: [number, number, number] = [...pesos.chuva] as [number, number, number];
    chuva[indice] = novoValor;
    aplicar({ ...pesos, chuva });
  }

  function atualizarHistorico(chave: keyof Pesos['historico'], novoValor: number) {
    aplicar({
      ...pesos,
      historico: { ...pesos.historico, [chave]: novoValor },
    });
  }

  function atualizarCondicao(chave: keyof Pesos['condicao'], novoValor: number) {
    aplicar({
      ...pesos,
      condicao: { ...pesos.condicao, [chave]: novoValor },
    });
  }

  function restaurarPadrao() {
    aplicar(clonarPesos(PESOS_PADRAO));
  }

  const tetoTeorico =
    Math.max(pesos.chuva[0], pesos.chuva[1], pesos.chuva[2]) +
    Math.max(
      pesos.historico.sem,
      pesos.historico.eventual,
      pesos.historico.recorrente,
      pesos.historico.cronico
    ) +
    pesos.tetoEstado +
    pesos.semLimpeza +
    pesos.mare;

  const limitesInvertidos = pesos.limiteAtencao >= pesos.limiteCritico;

  const estiloGrupo = {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 10,
    paddingTop: 10,
    borderTop: '1px solid var(--border-color, #e0e3e7)',
  };

  const estiloTituloGrupo = {
    fontSize: '0.75rem',
    fontWeight: 500,
    color: 'var(--text-muted, #5f6368)',
    letterSpacing: '0.01em',
  };

  return (
    <section
      aria-label="Pesos da nota"
      style={{
        background: 'var(--bg-surface, #ffffff)',
        border: '1px solid var(--border-color, #e0e3e7)',
        borderRadius: 12,
        overflow: 'hidden',
        color: 'var(--text-primary, #1f1f1f)',
        fontFamily: 'var(--font-texto), Roboto, system-ui, sans-serif',
      }}
    >
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={conteudoId}
        onClick={() => setAberto((v) => !v)}
        style={{
          width: '100%',
          minHeight: 44,
          padding: '10px 12px',
          border: 'none',
          background: aberto ? 'var(--bg-app, #f6f8fc)' : 'var(--bg-surface, #ffffff)',
          color: 'var(--text-primary, #1f1f1f)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          textAlign: 'left',
          fontSize: '0.875rem',
          fontWeight: 500,
          fontFamily: 'inherit',
          cursor: 'pointer',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <SlidersHorizontal
            size={16}
            aria-hidden="true"
            style={{ color: 'var(--text-secondary, #444746)', flexShrink: 0 }}
          />
          <span>Pesos da nota</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {!ehPadrao && (
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 500,
                color: 'var(--marca-agua, #0b57d0)',
              }}
            >
              Ajustado
            </span>
          )}
          {aberto ? (
            <ChevronUp size={16} aria-hidden="true" style={{ color: 'var(--text-muted, #5f6368)' }} />
          ) : (
            <ChevronDown size={16} aria-hidden="true" style={{ color: 'var(--text-muted, #5f6368)' }} />
          )}
        </span>
      </button>

      {aberto && (
        <div
          id={conteudoId}
          style={{
            padding: 12,
            borderTop: '1px solid var(--border-color, #e0e3e7)',
            background: 'var(--bg-surface, #ffffff)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <p
            style={{
              margin: 0,
              padding: '8px 10px',
              borderRadius: 8,
              background: 'var(--bg-app, #f6f8fc)',
              border: '1px solid var(--border-color, #e0e3e7)',
              fontSize: '0.75rem',
              lineHeight: 1.45,
              color: 'var(--text-secondary, #444746)',
            }}
          >
            Os pesos são uma hipótese inicial e serão calibrados no piloto.
          </p>

          <div
            style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted, #5f6368)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Soma máxima: {tetoTeorico} pts · Crítico ≥ {pesos.limiteCritico} · Atenção ≥{' '}
            {pesos.limiteAtencao}
          </div>

          {/* Chuva prevista */}
          <div style={estiloGrupo}>
            <div style={estiloTituloGrupo}>Chuva prevista em 24 h</div>
            <CampoPeso
              id={`${baseId}-chuva-0`}
              rotulo="Acima de 0 até 10 mm"
              valor={pesos.chuva[0]}
              padrao={PESOS_PADRAO.chuva[0]}
              min={0}
              max={50}
              onAlterar={(v) => atualizarChuva(0, v)}
            />
            <CampoPeso
              id={`${baseId}-chuva-1`}
              rotulo="Acima de 10 até 30 mm"
              valor={pesos.chuva[1]}
              padrao={PESOS_PADRAO.chuva[1]}
              min={0}
              max={60}
              onAlterar={(v) => atualizarChuva(1, v)}
            />
            <CampoPeso
              id={`${baseId}-chuva-2`}
              rotulo="Acima de 30 mm"
              valor={pesos.chuva[2]}
              padrao={PESOS_PADRAO.chuva[2]}
              min={0}
              max={80}
              onAlterar={(v) => atualizarChuva(2, v)}
            />
          </div>

          {/* Histórico de alagamento */}
          <div style={estiloGrupo}>
            <div style={estiloTituloGrupo}>Histórico de alagamento</div>
            <CampoPeso
              id={`${baseId}-hist-sem`}
              rotulo="Sem registro"
              valor={pesos.historico.sem}
              padrao={PESOS_PADRAO.historico.sem}
              min={0}
              max={40}
              onAlterar={(v) => atualizarHistorico('sem', v)}
            />
            <CampoPeso
              id={`${baseId}-hist-eventual`}
              rotulo="Eventual"
              valor={pesos.historico.eventual}
              padrao={PESOS_PADRAO.historico.eventual}
              min={0}
              max={50}
              onAlterar={(v) => atualizarHistorico('eventual', v)}
            />
            <CampoPeso
              id={`${baseId}-hist-recorrente`}
              rotulo="Recorrente"
              valor={pesos.historico.recorrente}
              padrao={PESOS_PADRAO.historico.recorrente}
              min={0}
              max={60}
              onAlterar={(v) => atualizarHistorico('recorrente', v)}
            />
            <CampoPeso
              id={`${baseId}-hist-cronico`}
              rotulo="Crônico"
              valor={pesos.historico.cronico}
              padrao={PESOS_PADRAO.historico.cronico}
              min={0}
              max={70}
              onAlterar={(v) => atualizarHistorico('cronico', v)}
            />
          </div>

          {/* Estado atual (relato de boca de lobo) */}
          <div style={estiloGrupo}>
            <div style={estiloTituloGrupo}>Estado atual (relato)</div>
            <CampoPeso
              id={`${baseId}-cond-areia`}
              rotulo="Areia ou entulho"
              valor={pesos.condicao.areia_entulho}
              padrao={PESOS_PADRAO.condicao.areia_entulho}
              min={0}
              max={50}
              onAlterar={(v) => atualizarCondicao('areia_entulho', v)}
            />
            <CampoPeso
              id={`${baseId}-cond-lixo`}
              rotulo="Lixo"
              valor={pesos.condicao.lixo}
              padrao={PESOS_PADRAO.condicao.lixo}
              min={0}
              max={50}
              onAlterar={(v) => atualizarCondicao('lixo', v)}
            />
            <CampoPeso
              id={`${baseId}-cond-obstrucao`}
              rotulo="Obstrução total"
              valor={pesos.condicao.obstrucao_total}
              padrao={PESOS_PADRAO.condicao.obstrucao_total}
              min={0}
              max={60}
              onAlterar={(v) => atualizarCondicao('obstrucao_total', v)}
            />
            <CampoPeso
              id={`${baseId}-confirmacao`}
              rotulo="Confirmação adicional"
              valor={pesos.confirmacao}
              padrao={PESOS_PADRAO.confirmacao}
              min={0}
              max={20}
              onAlterar={(v) => aplicar({ ...pesos, confirmacao: v })}
            />
            <CampoPeso
              id={`${baseId}-teto-estado`}
              rotulo="Teto do estado atual"
              valor={pesos.tetoEstado}
              padrao={PESOS_PADRAO.tetoEstado}
              min={0}
              max={60}
              onAlterar={(v) => aplicar({ ...pesos, tetoEstado: v })}
            />
          </div>

          {/* Tempo sem limpeza e maré */}
          <div style={estiloGrupo}>
            <div style={estiloTituloGrupo}>Tempo sem limpeza e maré</div>
            <CampoPeso
              id={`${baseId}-sem-limpeza`}
              rotulo="Mais de 30 dias sem limpeza"
              valor={pesos.semLimpeza}
              padrao={PESOS_PADRAO.semLimpeza}
              min={0}
              max={30}
              onAlterar={(v) => aplicar({ ...pesos, semLimpeza: v })}
            />
            <CampoPeso
              id={`${baseId}-mare`}
              rotulo="Maré alta em ponto baixo"
              valor={pesos.mare}
              padrao={PESOS_PADRAO.mare}
              min={0}
              max={30}
              onAlterar={(v) => aplicar({ ...pesos, mare: v })}
            />
          </div>

          {/* Limites de classificação */}
          <div style={estiloGrupo}>
            <div style={estiloTituloGrupo}>Limites de classificação</div>
            <CampoPeso
              id={`${baseId}-lim-critico`}
              rotulo="Crítico (vermelho)"
              valor={pesos.limiteCritico}
              padrao={PESOS_PADRAO.limiteCritico}
              min={10}
              max={100}
              onAlterar={(v) => aplicar({ ...pesos, limiteCritico: v })}
            />
            <CampoPeso
              id={`${baseId}-lim-atencao`}
              rotulo="Atenção (laranja)"
              valor={pesos.limiteAtencao}
              padrao={PESOS_PADRAO.limiteAtencao}
              min={5}
              max={95}
              onAlterar={(v) => aplicar({ ...pesos, limiteAtencao: v })}
            />
            {limitesInvertidos && (
              <p
                role="status"
                style={{
                  margin: 0,
                  fontSize: '0.75rem',
                  color: 'var(--cor-atencao-texto, #8a4b00)',
                }}
              >
                O limite de atenção deve ficar abaixo do limite crítico.
              </p>
            )}
          </div>

          {/* Rodapé com ação Restaurar padrão */}
          <div
            style={{
              paddingTop: 10,
              borderTop: '1px solid var(--border-color, #e0e3e7)',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <button
              type="button"
              onClick={restaurarPadrao}
              disabled={ehPadrao}
              style={{
                minHeight: 36,
                padding: '0 16px',
                borderRadius: 999,
                border: '1px solid var(--border-color, #e0e3e7)',
                background: ehPadrao ? 'var(--bg-app, #f6f8fc)' : 'var(--bg-surface, #ffffff)',
                color: ehPadrao ? 'var(--text-muted, #5f6368)' : 'var(--marca-agua, #0b57d0)',
                fontSize: '0.8125rem',
                fontWeight: 500,
                fontFamily: 'inherit',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: ehPadrao ? 'not-allowed' : 'pointer',
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Restaurar padrão
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default PesosNota;
