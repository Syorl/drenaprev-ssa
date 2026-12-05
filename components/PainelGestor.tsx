'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type {
  RespostaPontos,
  RespostaPrevisao,
  ResultadoRota,
} from '@/lib/tipos';
import { Contadores } from './Contadores';
import { Simulador } from './Simulador';
import { Mapa } from './Mapa';
import { PainelPonto } from './PainelPonto';

const CHUVA_INICIAL = 40;
const EQUIPES_INICIAL = 1;

const CONTADORES_VAZIOS: RespostaPontos['contadores'] = {
  criticos: 0,
  atencao: 0,
  controlados: 0,
  reparo: 0,
};

const ROTA_VAZIA: ResultadoRota = {
  capacidade: EQUIPES_INICIAL * 12,
  rotas: [],
  descobertos: [],
  curva: [
    { equipes: 1, cobertos: 0, descobertos: 0 },
    { equipes: 2, cobertos: 0, descobertos: 0 },
    { equipes: 3, cobertos: 0, descobertos: 0 },
  ],
};

export function PainelGestor() {
  const [chuva, setChuva] = useState<number>(CHUVA_INICIAL);
  const [mareAlta, setMareAlta] = useState<boolean>(false);
  const [equipes, setEquipes] = useState<number>(EQUIPES_INICIAL);

  const [dadosPontos, setDadosPontos] = useState<RespostaPontos | null>(null);
  const [resultadoRota, setResultadoRota] = useState<ResultadoRota>(ROTA_VAZIA);
  const [carregandoCenario, setCarregandoCenario] = useState<boolean>(true);
  const [erroCenario, setErroCenario] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [previsao, setPrevisao] = useState<RespostaPrevisao | null>(null);
  const [carregandoPrevisao, setCarregandoPrevisao] = useState<boolean>(true);
  const [pontoSelecionadoId, setPontoSelecionadoId] = useState<number | null>(
    null
  );
  const [mostrarRotas, setMostrarRotas] = useState<boolean>(true);
  const [ehGestor, setEhGestor] = useState<boolean>(false);
  const [saindo, setSaindo] = useState<boolean>(false);

  const previsaoAplicadaRef = useRef(false);

  // Verifica se há sessão ativa de gestor
  useEffect(() => {
    let ativo = true;
    async function checarSessao() {
      try {
        const res = await fetch('/api/login', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { gestor?: boolean };
        if (ativo) setEhGestor(Boolean(data.gestor));
      } catch {
        // mantém false silenciosamente
      }
    }
    checarSessao();
    return () => {
      ativo = false;
    };
  }, []);

  // Recarrega o cenário quando a aba volta a ficar visível (ex.: após relato no celular)
  useEffect(() => {
    const onFocus = () => setReloadTick((n) => n + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  async function handleSair() {
    setSaindo(true);
    try {
      await fetch('/api/login', { method: 'DELETE' });
      setEhGestor(false);
    } finally {
      setSaindo(false);
    }
  }

  // Busca previsão de hoje ao abrir a tela (GET /api/previsao)
  useEffect(() => {
    let ativo = true;
    async function carregarPrevisao() {
      setCarregandoPrevisao(true);
      try {
        const res = await fetch('/api/previsao', { cache: 'no-store' });
        if (!res.ok) throw new Error('Falha ao consultar previsão');
        const json = (await res.json()) as RespostaPrevisao;
        if (!ativo) return;
        setPrevisao(json);
        if (json.mm !== null && !previsaoAplicadaRef.current) {
          previsaoAplicadaRef.current = true;
          const mmClamped = Math.max(0, Math.min(80, Math.round(json.mm)));
          setChuva(mmClamped);
        }
      } catch {
        if (!ativo) return;
        setPrevisao({ mm: null, geradaEm: '', fonte: 'indisponível' });
      } finally {
        if (ativo) setCarregandoPrevisao(false);
      }
    }
    carregarPrevisao();
    return () => {
      ativo = false;
    };
  }, []);

  // Busca pontos e rotas reais da API sempre que o cenário muda
  useEffect(() => {
    const controller = new AbortController();
    let ativo = true;

    async function carregar() {
      setCarregandoCenario(true);
      setErroCenario(null);
      try {
        const [resPontos, resRotas] = await Promise.all([
          fetch(`/api/pontos?chuva=${chuva}&mare=${mareAlta ? 1 : 0}`, {
            cache: 'no-store',
            signal: controller.signal,
          }),
          fetch('/api/rotas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chuva, mare: mareAlta, equipes }),
            cache: 'no-store',
            signal: controller.signal,
          }),
        ]);

        if (!resPontos.ok || !resRotas.ok) {
          throw new Error(
            `Erro ao consultar dados (pontos: ${resPontos.status}, rotas: ${resRotas.status})`
          );
        }

        const [jsonPontos, jsonRotas] = (await Promise.all([
          resPontos.json(),
          resRotas.json(),
        ])) as [RespostaPontos, ResultadoRota];

        if (!ativo) return;
        setDadosPontos(jsonPontos);
        setResultadoRota(jsonRotas);
      } catch (err) {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErroCenario(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar os pontos e rotas da API.'
        );
      } finally {
        if (ativo) setCarregandoCenario(false);
      }
    }

    carregar();

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [chuva, mareAlta, equipes, reloadTick]);

  const handleUsarPrevisao = () => {
    if (previsao && previsao.mm !== null) {
      setChuva(Math.max(0, Math.min(80, Math.round(previsao.mm))));
    }
  };

  const pontos = dadosPontos?.pontos ?? [];
  const contadores = dadosPontos?.contadores ?? CONTADORES_VAZIOS;
  const pontoSelecionado =
    pontoSelecionadoId !== null
      ? pontos.find((p) => p.id === pontoSelecionadoId) ?? null
      : null;

  return (
    <div className="gestor-shell">
      {/* Faixa obrigatória de piloto simulado */}
      <div className="faixa-simulado" role="status">
        <span className="faixa-simulado-tag">
          <span className="faixa-simulado-dot" />
          Dados simulados — piloto Calçada
        </span>
        <span className="faixa-simulado-sub">
          Ferramenta de apoio para ordenar a rotina preventiva antes da chuva
          {carregandoCenario ? ' · atualizando...' : ''}
        </span>
      </div>

      {/* Cabeçalho */}
      <header className="gestor-header">
        <div className="gestor-brand">
          <div className="gestor-logo" aria-hidden="true">
            DP
          </div>
          <div>
            <h1>DrenaPrev SSA</h1>
            <p>
              A chuva tem previsão, então a limpeza pode ter prioridade ·
              Calçada, Salvador
            </p>
          </div>
        </div>

        <nav className="gestor-nav" aria-label="Navegação rápida">
          <button
            type="button"
            className="btn-nav"
            onClick={() => setReloadTick((n) => n + 1)}
            disabled={carregandoCenario}
            title="Recarregar pontos e relatos do servidor"
          >
            {carregandoCenario ? 'Atualizando...' : 'Atualizar'}
          </button>
          <Link href="/qr" className="btn-nav">
            QR Code (Projetor)
          </Link>
          <Link href="/relatar" className="btn-nav btn-nav-primary">
            + Enviar relato
          </Link>
          {ehGestor ? (
            <>
              <Link href="/gestor/relatos" className="btn-nav btn-nav-discreto">
                Triagem
              </Link>
              <button
                type="button"
                className="btn-nav btn-nav-discreto"
                onClick={handleSair}
                disabled={saindo}
              >
                {saindo ? 'Saindo...' : 'Sair'}
              </button>
            </>
          ) : (
            <Link href="/login" className="btn-nav btn-nav-discreto">
              Entrar
            </Link>
          )}
        </nav>
      </header>

      {erroCenario && (
        <div
          role="alert"
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            borderBottom: '2px solid #ef4444',
            padding: '8px 18px',
            fontSize: '0.88rem',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <span>⚠ {erroCenario}</span>
          <button
            type="button"
            className="btn-atalho"
            onClick={() => setReloadTick((n) => n + 1)}
            style={{ padding: '4px 10px' }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Contadores no topo */}
      <Contadores
        contadores={contadores}
        resultadoRota={resultadoRota}
        equipes={equipes}
      />

      {/* Área principal: Simulador + Mapa + Painel do Ponto */}
      <main className="gestor-main">
        <Simulador
          chuva={chuva}
          onChuvaChange={setChuva}
          mareAlta={mareAlta}
          onMareAltaChange={setMareAlta}
          equipes={equipes}
          onEquipesChange={setEquipes}
          previsao={previsao}
          carregandoPrevisao={carregandoPrevisao}
          onUsarPrevisao={handleUsarPrevisao}
          pontos={pontos}
          resultadoRota={resultadoRota}
          pontoSelecionadoId={pontoSelecionadoId}
          onSelecionarPonto={(id) => setPontoSelecionadoId(id)}
          mostrarRotas={mostrarRotas}
          onToggleMostrarRotas={() => setMostrarRotas((v) => !v)}
        />

        <Mapa
          pontos={pontos}
          resultadoRota={resultadoRota}
          pontoSelecionadoId={pontoSelecionadoId}
          onSelecionarPonto={(id) => setPontoSelecionadoId(id)}
          mostrarRotas={mostrarRotas}
        />

        {pontoSelecionado && dadosPontos && (
          <PainelPonto
            ponto={pontoSelecionado}
            resultadoRota={resultadoRota}
            agora={dadosPontos.cenario.agora}
            onFechar={() => setPontoSelecionadoId(null)}
          />
        )}
      </main>
    </div>
  );
}
