'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Camera,
  ChevronUp,
  ListChecks,
  LogIn,
  LogOut,
  QrCode,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  Pesos,
  RespostaPontos,
  RespostaPrevisao,
  ResultadoRota,
} from '@/lib/tipos';
import { PESOS_PADRAO } from '@/lib/indice';
import { Contadores } from './Contadores';
import { Simulador } from './Simulador';
import { Mapa } from './Mapa';
import { PainelPonto } from './PainelPonto';
import { PesosNota, pesosSaoPadrao, serializarPesosQuery } from './PesosNota';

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

export function PainelGestor({ emDialogo = false }: { emDialogo?: boolean }) {
  const [chuva, setChuva] = useState<number>(CHUVA_INICIAL);
  const [mareAlta, setMareAlta] = useState<boolean>(false);
  const [equipes, setEquipes] = useState<number>(EQUIPES_INICIAL);
  const [pesos, setPesos] = useState<Pesos>(PESOS_PADRAO);

  const [dadosPontos, setDadosPontos] = useState<RespostaPontos | null>(null);
  const [resultadoRota, setResultadoRota] = useState<ResultadoRota>(ROTA_VAZIA);
  const [carregandoCenario, setCarregandoCenario] = useState<boolean>(true);
  const [erroCenario, setErroCenario] = useState<string | null>(null);
  const [avisoOk, setAvisoOk] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [previsao, setPrevisao] = useState<RespostaPrevisao | null>(null);
  const [carregandoPrevisao, setCarregandoPrevisao] = useState<boolean>(true);
  const [pontoSelecionadoId, setPontoSelecionadoId] = useState<number | null>(
    null
  );
  const [mostrarRotas, setMostrarRotas] = useState<boolean>(true);
  const [ehGestor, setEhGestor] = useState<boolean>(false);
  const [saindo, setSaindo] = useState<boolean>(false);
  // Só visual: folha inferior do simulador no celular (aberta/fechada)
  const [folhaAberta, setFolhaAberta] = useState<boolean>(false);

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
      const qPesos = pesosSaoPadrao(pesos) ? '' : '&pesos=' + serializarPesosQuery(pesos);
      try {
        const [resPontos, resRotas] = await Promise.all([
          fetch(`/api/pontos?chuva=${chuva}&mare=${mareAlta ? 1 : 0}${qPesos}`, {
            cache: 'no-store',
            signal: controller.signal,
          }),
          fetch('/api/rotas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chuva,
              mare: mareAlta,
              equipes,
              ...(pesosSaoPadrao(pesos) ? {} : { pesos }),
            }),
            cache: 'no-store',
            signal: controller.signal,
          }),
        ]);

        if (!resPontos.ok || !resRotas.ok) {
          throw new Error(
            'Não foi possível carregar os pontos e rotas da Calçada agora.'
          );
        }

        const [jsonPontos, jsonRotas] = (await Promise.all([
          resPontos.json(),
          resRotas.json(),
        ])) as [RespostaPontos, ResultadoRota];

        if (!ativo) return;
        setDadosPontos(jsonPontos);
        setResultadoRota(jsonRotas);
        if (reloadTick > 0) setAvisoOk('Cenário atualizado.');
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
  }, [chuva, mareAlta, equipes, reloadTick, pesos]);

  useEffect(() => {
    if (!avisoOk) return;
    const id = window.setTimeout(() => setAvisoOk(null), 3200);
    return () => window.clearTimeout(id);
  }, [avisoOk]);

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
    <MotionConfig reducedMotion="user">
    <div className="gestor-shell">
      {/* Faixa obrigatória de piloto simulado */}
      {!emDialogo && (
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
      )}

      {/* Cabeçalho */}
      {!emDialogo && (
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
            aria-label={carregandoCenario ? 'Atualizando' : 'Atualizar'}
          >
            <RefreshCw
              aria-hidden="true"
              className={carregandoCenario ? 'icone-girando' : undefined}
            />
            <span className="rotulo-nav">
              {carregandoCenario ? 'Atualizando...' : 'Atualizar'}
            </span>
          </button>
          <Link
            href="/qr"
            className="btn-nav btn-nav-so-desktop"
            aria-label="QR Code para o projetor"
          >
            <QrCode aria-hidden="true" />
            <span className="rotulo-nav">QR Code (Projetor)</span>
          </Link>
          {ehGestor ? (
            <>
              <Link
                href="/gestor/relatos"
                className="btn-nav btn-nav-discreto"
                aria-label="Triagem"
              >
                <ListChecks aria-hidden="true" />
                <span className="rotulo-nav">Triagem</span>
              </Link>
              <button
                type="button"
                className="btn-nav btn-nav-discreto"
                onClick={handleSair}
                disabled={saindo}
                aria-label="Sair"
              >
                <LogOut aria-hidden="true" />
                <span className="rotulo-nav">{saindo ? 'Saindo...' : 'Sair'}</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="btn-nav btn-nav-discreto"
              aria-label="Entrar"
            >
              <LogIn aria-hidden="true" />
              <span className="rotulo-nav">Entrar</span>
            </Link>
          )}
        </nav>
      </header>
      )}

      {erroCenario && (
        <div role="alert" className="estado-erro gestor-erro">
          <p>{erroCenario}</p>
          <button
            type="button"
            className="btn-secundario"
            onClick={() => setReloadTick((n) => n + 1)}
          >
            Tentar de novo
          </button>
        </div>
      )}

      {/* Área principal: controles à esquerda, mapa no centro, ponto à direita */}
      <main className="gestor-main">
        <motion.div
          className={`folha-simulador${folhaAberta ? ' aberta' : ''}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* Alça só aparece no celular: abre/fecha a folha do simulador */}
          <button
            type="button"
            className="folha-alca"
            aria-expanded={folhaAberta}
            onClick={() => setFolhaAberta((v) => !v)}
          >
            <span className="folha-alca-barra" aria-hidden="true" />
            <span className="folha-alca-linha">
              <SlidersHorizontal aria-hidden="true" />
              <span>
                Simulador · {chuva} mm · {equipes}{' '}
                {equipes === 1 ? 'equipe' : 'equipes'}
              </span>
              <ChevronUp aria-hidden="true" className="folha-alca-seta" />
            </span>
          </button>

          <Link href="/relatar" className="btn-escrever">
            <Camera aria-hidden="true" />
            Enviar relato
          </Link>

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
            onSelecionarPonto={(id) => {
              setPontoSelecionadoId(id);
              setFolhaAberta(false);
            }}
            mostrarRotas={mostrarRotas}
            onToggleMostrarRotas={() => setMostrarRotas((v) => !v)}
          />
          <PesosNota visivel={ehGestor} onChange={setPesos} />
        </motion.div>

        <div className="gestor-leitura">
          {carregandoCenario && !dadosPontos ? (
            <div className="esqueleto-lista esqueleto-contadores" aria-busy="true" aria-label="Carregando cenário">
              <div className="esqueleto esqueleto-chip" />
              <div className="esqueleto esqueleto-chip" />
              <div className="esqueleto esqueleto-chip" />
            </div>
          ) : (
            <Contadores
              contadores={contadores}
              resultadoRota={resultadoRota}
              equipes={equipes}
            />
          )}
          <div className="gestor-leitura-corpo">
            <Mapa
              pontos={pontos}
              resultadoRota={resultadoRota}
              pontoSelecionadoId={pontoSelecionadoId}
              onSelecionarPonto={(id) => setPontoSelecionadoId(id)}
              mostrarRotas={mostrarRotas}
            />
            {!carregandoCenario && !erroCenario && pontos.length === 0 && (
              <div className="estado-vazio estado-vazio-mapa">
                <p>Nenhuma boca de lobo neste cenário da Calçada.</p>
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setReloadTick((n) => n + 1)}
                >
                  Tentar de novo
                </button>
              </div>
            )}

            <AnimatePresence>
              {pontoSelecionado && dadosPontos && (
                <PainelPonto
                  key="painel-ponto"
                  ponto={pontoSelecionado}
                  resultadoRota={resultadoRota}
                  agora={dadosPontos.cenario.agora}
                  onFechar={() => setPontoSelecionadoId(null)}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <Link href="/relatar" className="btn-relatar-fab">
        <Camera aria-hidden="true" />
        Relatar
      </Link>
      {avisoOk && (
        <div className="snackbar snackbar-ok" role="status">
          {avisoOk}
        </div>
      )}
    </div>
    </MotionConfig>
  );
}
