'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { BASE, PONTO_DEMO_JURADO, pontosDemo, relatosDemo } from '@/lib/demo';
import { avaliarPonto } from '@/lib/indice';
import { gerarRota } from '@/lib/rota';
import type { PontoAvaliado, RelatoBoca, ResultadoRota } from '@/lib/tipos';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause } from 'lucide-react';
import { SlideBanca } from './SlideBanca';
import { SlideDiferencial } from './SlideDiferencial';
import { SlideNota } from './SlideNota';
import { SlideQrDemo } from './SlideQrDemo';
import { SlideUsabilidade } from './SlideUsabilidade';
import type { LinhaHeuristica } from './placarNielsen';
import styles from './pitch.module.css';

const TOTAL_SLIDES = 8;
const DEMO_AGORA = '2026-12-05T01:00:00-03:00';
const DURACAO_PITCH_SEG = 180;

const TITULOS_SLIDES = [
  'O problema',
  'Por onde começar',
  'Demo ao vivo',
  'Como a nota funciona',
  'O diferencial',
  'Piloto e indicadores',
  'Usabilidade',
  'Fecho',
];

function calcularCenarioDemo(): {
  criticosBase: number;
  rotaBase: ResultadoRota;
  criticosComRelato: number;
  rotaComRelato: ResultadoRota;
} {
  const pontos = pontosDemo(DEMO_AGORA);
  const relatos = relatosDemo(DEMO_AGORA);

  const avaliar = (rs: RelatoBoca[]): PontoAvaliado[] =>
    pontos.map((p) => ({
      ...p,
      verificar: false,
      avaliacao: avaliarPonto(
        p,
        rs.filter((r) => r.pontoId === p.id),
        { chuvaMm24h: 40, mareAlta: false, agora: DEMO_AGORA },
      ),
    }));

  const avaliadosBase = avaliar(relatos);
  const criticosBase = avaliadosBase.filter((p) => p.avaliacao.cor === 'critico').length;
  const rotaBase = gerarRota(avaliadosBase, 1, BASE);

  const relatosComJurado: RelatoBoca[] = [
    ...relatos,
    {
      id: 999,
      pontoId: PONTO_DEMO_JURADO,
      condicao: 'lixo',
      criadoEm: DEMO_AGORA,
      status: 'valido',
    },
  ];
  const avaliadosComRelato = avaliar(relatosComJurado);
  const criticosComRelato = avaliadosComRelato.filter(
    (p) => p.avaliacao.cor === 'critico',
  ).length;
  const rotaComRelato = gerarRota(avaliadosComRelato, 1, BASE);

  return { criticosBase, rotaBase, criticosComRelato, rotaComRelato };
}

function formatarTempo(segundos: number): string {
  const abs = Math.abs(segundos);
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  const sinal = segundos < 0 ? '-' : '';
  return `${sinal}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface PitchDeckProps {
  placar: LinhaHeuristica[];
}

export function PitchDeck({ placar }: PitchDeckProps) {
  const [slide, setSlide] = useState(0);
  const [mostrandoBanca, setMostrandoBanca] = useState(false);
  const [emTelaCheia, setEmTelaCheia] = useState(false);
  const [timerVisivel, setTimerVisivel] = useState(false);
  const [timerRodando, setTimerRodando] = useState(false);
  const [segundosPassados, setSegundosPassados] = useState(0);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const dadosDemo = useMemo(() => calcularCenarioDemo(), []);

  const irPara = useCallback((indice: number) => {
    const limitado = Math.max(0, Math.min(TOTAL_SLIDES - 1, indice));
    setMostrandoBanca(false);
    setSlide(limitado);
  }, []);

  const proximo = useCallback(() => {
    if (mostrandoBanca) return;
    setSlide((atual) => Math.min(TOTAL_SLIDES - 1, atual + 1));
  }, [mostrandoBanca]);

  const anterior = useCallback(() => {
    if (mostrandoBanca) {
      setMostrandoBanca(false);
      return;
    }
    setSlide((atual) => Math.max(0, atual - 1));
  }, [mostrandoBanca]);

  const alternarTelaCheia = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Navegador pode bloquear fullscreen fora de gesto do usuário
    }
  }, []);

  // Lê hash inicial (#1..#7 ou #banca) após montar
  useEffect(() => {
    const lerHash = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash === 'banca') {
        setMostrandoBanca(true);
        return;
      }
      const num = Number.parseInt(hash, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= TOTAL_SLIDES) {
        setMostrandoBanca(false);
        setSlide(num - 1);
      }
    };
    lerHash();
    window.addEventListener('hashchange', lerHash);
    return () => window.removeEventListener('hashchange', lerHash);
  }, []);

  // Atualiza hash sem poluir histórico
  useEffect(() => {
    const destino = mostrandoBanca ? '#banca' : `#${slide + 1}`;
    if (window.location.hash !== destino) {
      window.history.replaceState(null, '', destino);
    }
  }, [slide, mostrandoBanca]);

  // Monitora estado de tela cheia
  useEffect(() => {
    const onFsChange = () => setEmTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Cronômetro discreto opcional (atalho T)
  useEffect(() => {
    if (!timerRodando) return;
    const id = window.setInterval(() => {
      setSegundosPassados((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRodando]);

  // Navegação por teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      const tag = alvo?.tagName ?? '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        proximo();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        anterior();
        return;
      }
      if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        proximo();
        return;
      }
      if (e.key === 'Home') {
        e.preventDefault();
        irPara(0);
        return;
      }
      if (e.key === 'End') {
        e.preventDefault();
        irPara(TOTAL_SLIDES - 1);
        return;
      }
      if (e.key === 'Escape' && mostrandoBanca) {
        e.preventDefault();
        setMostrandoBanca(false);
        return;
      }
      if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        setMostrandoBanca((v) => !v);
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        void alternarTelaCheia();
        return;
      }
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        if (!timerVisivel) {
          setTimerVisivel(true);
          setTimerRodando(true);
        } else {
          setTimerRodando((r) => !r);
        }
        return;
      }
      if (e.key >= '1' && e.key <= String(TOTAL_SLIDES) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        irPara(Number(e.key) - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [alternarTelaCheia, anterior, irPara, mostrandoBanca, proximo, timerVisivel]);

  // Navegação por toque (swipe horizontal)
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) proximo();
      else anterior();
    }
  };

  const progressoPct = mostrandoBanca
    ? 100
    : Math.round(((slide + 1) / TOTAL_SLIDES) * 100);
  const restante = DURACAO_PITCH_SEG - segundosPassados;

  return (
    <div
      className={styles.deckRoot}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      role="region"
      aria-label="Apresentação DrenaPrev SSA"
    >
      <div className={styles.progressTrack} aria-hidden="true">
        <div
          className={`${styles.progressFill} ${mostrandoBanca ? styles.progressFillBanca : ''}`}
          style={{ width: `${progressoPct}%` }}
        />
      </div>

      <header className={styles.topBar}>
        <div className={styles.brandCluster}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.brandMark}
            src="/brand/drenaprev-simbolo.svg"
            alt=""
            width={34}
            height={34}
          />
          <span className={styles.brandText}>DrenaPrev SSA</span>
          <span className={styles.simBadge}>
            <span className={styles.simDot} />
            Dados simulados — piloto Calçada
          </span>
        </div>

        <div className={styles.topRight}>
          {timerVisivel && (
            <button
              type="button"
              className={`${styles.timerPill} ${
                restante < 0
                  ? styles.timerPillEstourado
                  : restante <= 30
                    ? styles.timerPillAlerta
                    : ''
              }`}
              onClick={() => setTimerRodando((r) => !r)}
              onDoubleClick={() => {
                setSegundosPassados(0);
                setTimerRodando(false);
              }}
              title="Clique para pausar/retomar · duplo clique para zerar"
            >
              {timerRodando ? (
                <span className={styles.timerLive} aria-hidden="true" />
              ) : (
                <Pause size={16} strokeWidth={1.75} aria-hidden="true" />
              )}
              {formatarTempo(restante)}
            </button>
          )}
          <Link href="/" className={styles.ctrlBtn}>
            Mapa (/)
          </Link>
        </div>
      </header>

      <main className={styles.stage} aria-live="polite">
        {mostrandoBanca ? (
          <SlideBanca onVoltar={() => setMostrandoBanca(false)} />
        ) : slide === 0 ? (
          /* Slide 1: O problema na rua */
          <div className={styles.slideInner}>
            <div>
              <div className={`${styles.kicker} ${styles.kickerAlerta}`}>
                01 · O problema na rua
              </div>
              <h1 className={styles.headline}>
                A rua alaga e a água para na porta do comércio.
              </h1>
            </div>

            <p className={styles.lead}>
              Na Calçada, bocas de lobo cheias de <strong>terra, entulho e lixo</strong>{' '}
              travam o escoamento antes mesmo da chuva atingir o pico.
            </p>

            <div className={styles.grid3}>
              <div className={`${styles.card} ${styles.cardCritico}`}>
                <span className={styles.cardTag}>Na calçada</span>
                <div className={styles.cardTitle}>Bocas de lobo obstruídas</div>
                <p className={styles.cardText}>
                  Areia, entulho e resíduos acumulados reduzem a vazão ou fecham a
                  passagem da água nos pontos mais sensíveis.
                </p>
              </div>

              <div className={styles.card}>
                <span className={styles.cardTag}>Na hora da chuva</span>
                <div className={styles.cardTitle}>Água na porta de lojas e casas</div>
                <p className={styles.cardText}>
                  Sem escoamento local, o alagamento trava a circulação, afeta o comércio
                  e expõe quem precisa passar pela via.
                </p>
              </div>

              <div className={styles.card}>
                <span className={styles.cardTag}>Hoje</span>
                <div className={styles.cardTitle}>Reação depois do alagamento</div>
                <p className={styles.cardText}>
                  O alerta costuma chegar quando a rua já está cheia de água — tarde
                  demais para agir preventivamente.
                </p>
              </div>
            </div>
          </div>
        ) : slide === 1 ? (
          /* Slide 2: Prefeitura já limpa — por onde começar e o que fica de fora */
          <div className={styles.slideInner}>
            <div>
              <div className={styles.kicker}>02 · Ordenar a rotina</div>
              <h1 className={`${styles.headline} ${styles.headlineWide}`}>
                A prefeitura já limpa. A pergunta é por onde começar — e o que fica de
                fora.
              </h1>
            </div>

            <div className={styles.orgRow} aria-label="Órgãos que já atuam em Salvador">
              <div className={styles.orgChip}>
                Seman <span className={styles.orgChipSub}>· manutenção e drenagem</span>
              </div>
              <div className={styles.orgChip}>
                Limpurb <span className={styles.orgChipSub}>· limpeza urbana</span>
              </div>
              <div className={styles.orgChip}>
                Codesal <span className={styles.orgChipSub}>· defesa civil na chuva</span>
              </div>
            </div>

            <div className={styles.grid2}>
              <div className={`${styles.card} ${styles.cardDestaque}`}>
                <span className={styles.questionNum}>01</span>
                <div className={styles.cardTitle}>Por onde começar antes da chuva?</div>
                <p className={styles.cardText}>
                  Cruzar a previsão de chuva nas próximas 48 horas com o histórico do
                  ponto e o estado atual para ordenar a fila de limpeza.
                </p>
              </div>

              <div className={`${styles.card} ${styles.cardCritico}`}>
                <span className={`${styles.questionNum} ${styles.questionNumRed}`}>
                  02
                </span>
                <div className={styles.cardTitle}>O que vai ficar descoberto?</div>
                <p className={styles.cardText}>
                  Com capacidade finita de equipes, deixar visível quais pontos críticos
                  não cabem no turno — antes da água subir.
                </p>
              </div>
            </div>

            <p className={styles.lead}>
              O DrenaPrev SSA não substitui as equipes da prefeitura: ele{' '}
              <strong>ordena a rotina preventiva</strong> com base na previsão do dia.
            </p>
          </div>
        ) : slide === 2 ? (
          /* Slide 3: Demo ao vivo + QR */
          <SlideQrDemo
            criticosBase={dadosDemo.criticosBase}
            cobertos1Equipe={dadosDemo.rotaBase.rotas[0]?.itens.length ?? 12}
            descobertos1Equipe={dadosDemo.rotaBase.descobertos.length}
            descobertosComRelato={dadosDemo.rotaComRelato.descobertos.length}
            criticosComRelato={dadosDemo.criticosComRelato}
          />
        ) : slide === 3 ? (
          /* Slide 4: Como a nota funciona */
          <SlideNota />
        ) : slide === 4 ? (
          /* Slide 5: O diferencial — descobertos e +1 equipe */
          <SlideDiferencial
            rotaBase={dadosDemo.rotaBase}
            criticosBase={dadosDemo.criticosBase}
            rotaComRelato={dadosDemo.rotaComRelato}
            criticosComRelato={dadosDemo.criticosComRelato}
          />
        ) : slide === 5 ? (
          /* Slide 6: Piloto na Calçada, sem sensores, 3 indicadores */
          <div className={styles.slideInner}>
            <div>
              <div className={styles.kicker}>06 · Piloto na Calçada</div>
              <h1 className={`${styles.headline} ${styles.headlineWide}`}>
                Começa na Calçada, sem sensores, medindo 3 indicadores.
              </h1>
            </div>

            <div className={styles.grid2}>
              <div className={styles.card}>
                <span className={styles.cardTag}>Zero hardware na rua</span>
                <div className={styles.cardTitle}>Pronto para operar no navegador</div>
                <p className={styles.cardText}>
                  Usa previsão pública (Open-Meteo), cadastro de pontos e rotina da
                  prefeitura + foto do cidadão via QR code, sem cadastro e com aprovação
                  do gestor.
                </p>
              </div>

              <div className={styles.card}>
                <span className={styles.cardTag}>Escopo controlado</span>
                <div className={styles.cardTitle}>Piloto enxuto para calibrar regras</div>
                <p className={styles.cardText}>
                  Começa com 40 pontos na Calçada para validar pesos, rota e validação de
                  relatos em operação real antes de expandir para outros bairros.
                </p>
              </div>
            </div>

            <div className={styles.grid3}>
              <div className={`${styles.card} ${styles.cardVerde}`}>
                <span className={styles.kpiNum}>INDICADOR 01</span>
                <div className={styles.cardTitle}>Críticos limpos antes da chuva</div>
                <p className={styles.cardText}>
                  Quantos dos pontos críticos previstos foram atendidos antes da chuva
                  cair.
                </p>
              </div>

              <div className={`${styles.card} ${styles.cardDestaque}`}>
                <span className={styles.kpiNum}>INDICADOR 02</span>
                <div className={styles.cardTitle}>Reincidência</div>
                <p className={styles.cardText}>
                  Pontos que voltam a apresentar obstrução ou alagamento após a limpeza
                  preventiva.
                </p>
              </div>

              <div className={styles.card}>
                <span className={styles.kpiNum}>INDICADOR 03</span>
                <div className={styles.cardTitle}>Tempo até a limpeza</div>
                <p className={styles.cardText}>
                  Intervalo entre o alerta crítico ou relato validado e a execução em
                  campo.
                </p>
              </div>
            </div>
          </div>
        ) : slide === 6 ? (
          <SlideUsabilidade linhas={placar} />
        ) : (
          /* Slide 8: Fecho */
          <div className={`${styles.slideInner} ${styles.slideInnerCenter}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={styles.fechoLogo}
              src="/brand/drenaprev-horizontal.svg"
              alt="DrenaPrev SSA"
              width={300}
              height={64}
            />
            <div className={styles.kicker}>Piloto Calçada, Salvador</div>
            <h1 className={styles.headlineFecho}>
              “A chuva tem previsão, então a limpeza pode ter prioridade.”
            </h1>
            <div className={styles.fechoDivider} aria-hidden="true" />
            <div className={styles.fechoPills}>
              <span className={styles.fechoPill}>Ordena a rotina antes da chuva</span>
              <span className={styles.fechoPill}>Mostra o que fica descoberto</span>
              <span className={styles.fechoPill}>Mede quanto +1 equipe resolve</span>
            </div>
            <div className={styles.actionRow}>
              <Link href="/" className={styles.btnPrimary}>
                Abrir mapa do gestor (/)
              </Link>
              <Link href="/qr" className={styles.btnSecondary}>
                Abrir QR de relato (/qr)
              </Link>
            </div>
          </div>
        )}
      </main>

      <footer className={styles.bottomBar}>
        <div className={styles.dots} role="tablist" aria-label="Slides da apresentação">
          {TITULOS_SLIDES.map((titulo, idx) => (
            <button
              key={titulo}
              type="button"
              role="tab"
              aria-selected={!mostrandoBanca && slide === idx}
              aria-label={`Slide ${idx + 1}: ${titulo}`}
              title={`${idx + 1}. ${titulo}`}
              className={`${styles.dotBtn} ${
                !mostrandoBanca && slide === idx ? styles.dotBtnAtivo : ''
              }`}
              onClick={() => irPara(idx)}
            />
          ))}
        </div>

        <div className={styles.controls}>
          <span className={styles.counter}>
            {mostrandoBanca ? 'Banca' : `${slide + 1} / ${TOTAL_SLIDES}`}
          </span>

          <button
            type="button"
            className={styles.ctrlBtn}
            onClick={anterior}
            disabled={!mostrandoBanca && slide === 0}
            aria-label="Slide anterior"
          >
            <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            Anterior
          </button>

          <button
            type="button"
            className={styles.ctrlBtn}
            onClick={proximo}
            disabled={mostrandoBanca || slide === TOTAL_SLIDES - 1}
            aria-label="Próximo slide"
          >
            Próximo
            <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={styles.ctrlBtn}
            onClick={() => void alternarTelaCheia()}
            title="Alternar tela cheia (tecla F)"
          >
            {emTelaCheia ? (
              <Minimize2 size={18} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Maximize2 size={18} strokeWidth={1.75} aria-hidden="true" />
            )}
            {emTelaCheia ? 'Sair tela cheia (F)' : 'Tela cheia (F)'}
          </button>

          <button
            type="button"
            className={`${styles.ctrlBtn} ${
              mostrandoBanca ? styles.ctrlBtnBancaAtivo : styles.ctrlBtnBanca
            }`}
            onClick={() => setMostrandoBanca((v) => !v)}
            title="Slide extra com respostas às perguntas duras da banca (tecla Q)"
          >
            Banca (Q)
          </button>
        </div>
      </footer>
    </div>
  );
}
