'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type {
  RespostaPontos,
  RespostaPrevisao,
  ResultadoRota,
} from '@/lib/tipos';
import {
  gerarRotaLocal,
  mockPrevisao,
  mockRespostaPontos,
} from '@/lib/mock';
import { Contadores } from './Contadores';
import { Simulador } from './Simulador';
import { Mapa } from './Mapa';
import { PainelPonto } from './PainelPonto';

const CHUVA_INICIAL = 40;
const EQUIPES_INICIAL = 1;

export function PainelGestor() {
  const [chuva, setChuva] = useState<number>(CHUVA_INICIAL);
  const [mareAlta, setMareAlta] = useState<boolean>(false);
  const [equipes, setEquipes] = useState<number>(EQUIPES_INICIAL);

  const [dadosPontos, setDadosPontos] = useState<RespostaPontos>(() =>
    mockRespostaPontos(CHUVA_INICIAL, false)
  );
  const [resultadoRota, setResultadoRota] = useState<ResultadoRota>(() => {
    const inicial = mockRespostaPontos(CHUVA_INICIAL, false);
    return gerarRotaLocal(inicial.pontos, EQUIPES_INICIAL);
  });

  const [previsao, setPrevisao] = useState<RespostaPrevisao | null>(null);
  const [carregandoPrevisao, setCarregandoPrevisao] = useState<boolean>(true);
  const [pontoSelecionadoId, setPontoSelecionadoId] = useState<number | null>(
    null
  );
  const [mostrarRotas, setMostrarRotas] = useState<boolean>(true);
  const [fonteDados, setFonteDados] = useState<'api' | 'mock'>('mock');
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

  async function handleSair() {
    setSaindo(true);
    try {
      await fetch('/api/login', { method: 'DELETE' });
      setEhGestor(false);
    } finally {
      setSaindo(false);
    }
  }

  // Busca previsão de hoje ao abrir a tela
  useEffect(() => {
    let ativo = true;
    async function carregarPrevisao() {
      setCarregandoPrevisao(true);
      try {
        const res = await fetch('/api/previsao', { cache: 'no-store' });
        if (!res.ok) throw new Error('API previsão indisponível');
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
        setPrevisao(mockPrevisao());
      } finally {
        if (ativo) setCarregandoPrevisao(false);
      }
    }
    carregarPrevisao();
    return () => {
      ativo = false;
    };
  }, []);

  // Busca pontos e rotas sempre que cenário muda (tenta API, cai para mock se ainda não existir)
  useEffect(() => {
    const controller = new AbortController();
    let ativo = true;

    async function carregar() {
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
          throw new Error('Rotas de API ainda indisponíveis');
        }

        const [jsonPontos, jsonRotas] = (await Promise.all([
          resPontos.json(),
          resRotas.json(),
        ])) as [RespostaPontos, ResultadoRota];

        if (!ativo) return;
        setDadosPontos(jsonPontos);
        setResultadoRota(jsonRotas);
        setFonteDados('api');
      } catch (err) {
        if (!ativo) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const mockP = mockRespostaPontos(chuva, mareAlta);
        const mockR = gerarRotaLocal(mockP.pontos, equipes);
        setDadosPontos(mockP);
        setResultadoRota(mockR);
        setFonteDados('mock');
      }
    }

    carregar();

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [chuva, mareAlta, equipes]);

  const handleUsarPrevisao = () => {
    if (previsao && previsao.mm !== null) {
      setChuva(Math.max(0, Math.min(80, Math.round(previsao.mm))));
    }
  };

  const pontoSelecionado =
    pontoSelecionadoId !== null
      ? dadosPontos.pontos.find((p) => p.id === pontoSelecionadoId) ?? null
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
          {fonteDados === 'mock' ? ' · modo local' : ' · conectado ao banco'}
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

      {/* Contadores no topo */}
      <Contadores
        contadores={dadosPontos.contadores}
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
          pontos={dadosPontos.pontos}
          resultadoRota={resultadoRota}
          pontoSelecionadoId={pontoSelecionadoId}
          onSelecionarPonto={(id) => setPontoSelecionadoId(id)}
          mostrarRotas={mostrarRotas}
          onToggleMostrarRotas={() => setMostrarRotas((v) => !v)}
        />

        <Mapa
          pontos={dadosPontos.pontos}
          resultadoRota={resultadoRota}
          pontoSelecionadoId={pontoSelecionadoId}
          onSelecionarPonto={(id) => setPontoSelecionadoId(id)}
          mostrarRotas={mostrarRotas}
        />

        {pontoSelecionado && (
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
