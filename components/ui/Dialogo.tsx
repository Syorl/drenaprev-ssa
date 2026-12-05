'use client';

import { X, ArrowLeft } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import styles from './Dialogo.module.css';

const SELETOR_FOCO =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focaveis(raiz: HTMLElement): HTMLElement[] {
  return Array.from(raiz.querySelectorAll<HTMLElement>(SELETOR_FOCO)).filter(
    (el) => el.tabIndex >= 0 && el.getClientRects().length > 0,
  );
}

function rotaAtiva(pathname: string, rota: string): boolean {
  return pathname === rota || pathname.startsWith(`${rota}/`);
}

export function Dialogo(props: {
  titulo: string;
  children: ReactNode;
  amplo?: boolean;
  /** Caminho desta tela. O slot paralelo pode continuar montado depois do fechamento. */
  rota: string;
}) {
  return (
    <Suspense fallback={null}>
      <DialogoInterno {...props} />
    </Suspense>
  );
}

function DialogoInterno({
  titulo,
  children,
  amplo = false,
  rota,
}: {
  titulo: string;
  children: ReactNode;
  amplo?: boolean;
  rota: string;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const ativo = rotaAtiva(pathname, rota);
  const ativoRef = useRef(ativo);
  ativoRef.current = ativo;

  const tituloId = useId();
  const raizRef = useRef<HTMLDivElement>(null);
  const origemRef = useRef<HTMLElement | null>(null);
  const fechandoRef = useRef(false);
  const [montado, setMontado] = useState(false);
  const [visivel, setVisivel] = useState(false);
  const [saindo, setSaindo] = useState(false);

  const fechar = useCallback(() => {
    if (fechandoRef.current) return;
    fechandoRef.current = true;
    setSaindo(true);
    const antes = `${window.location.pathname}${window.location.search}`;
    window.setTimeout(() => {
      if (!rotaAtiva(window.location.pathname, rota)) {
        fechandoRef.current = false;
        setSaindo(false);
        return;
      }
      router.back();
      window.setTimeout(() => {
        const agora = `${window.location.pathname}${window.location.search}`;
        fechandoRef.current = false;
        if (agora === antes) setSaindo(false);
      }, 400);
    }, 150);
  }, [router, rota]);

  useEffect(() => {
    setMontado(true);
  }, []);

  useEffect(() => {
    if (!ativo) {
      fechandoRef.current = false;
      setSaindo(false);
      setVisivel(false);
      return;
    }

    let vivo = true;
    const entrada = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (vivo) setVisivel(true);
      });
    });
    return () => {
      vivo = false;
      cancelAnimationFrame(entrada);
    };
  }, [ativo]);

  useEffect(() => {
    if (!ativo || !montado) return;

    const html = document.documentElement;
    const overflowHtml = html.style.overflow;
    const overflowBody = document.body.style.overflow;
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const raiz = raizRef.current;
    const marcados: HTMLElement[] = [];
    if (raiz) {
      for (const el of Array.from(document.body.children)) {
        if (!(el instanceof HTMLElement)) continue;
        if (el === raiz || raiz.contains(el) || el.hasAttribute('inert')) continue;
        el.setAttribute('inert', '');
        marcados.push(el);
      }
    }

    return () => {
      for (const el of marcados) el.removeAttribute('inert');
      html.style.overflow = overflowHtml;
      document.body.style.overflow = overflowBody;
      const origem = origemRef.current;
      if (origem && document.contains(origem)) {
        origem.focus({ preventScroll: true });
      }
    };
  }, [ativo, montado]);

  useLayoutEffect(() => {
    if (!ativo || !montado) return;
    const atual = document.activeElement;
    if (atual instanceof HTMLElement && atual !== document.body) {
      origemRef.current = atual;
    }
  }, [ativo, montado]);

  useEffect(() => {
    if (!ativo || !montado || !visivel) return;
    const raiz = raizRef.current;
    if (!raiz) return;
    const ativoEl = document.activeElement;
    if (!(ativoEl instanceof Node) || !raiz.contains(ativoEl)) {
      const campo = raiz.querySelector<HTMLElement>(
        'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      );
      const destino = campo ?? focaveis(raiz)[0] ?? raiz;
      destino.focus({ preventScroll: true });
    }
  }, [ativo, montado, visivel]);

  useEffect(() => {
    if (!ativo) return;

    function aoTeclar(e: KeyboardEvent) {
      const raiz = raizRef.current;
      if (!raiz) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        fechar();
        return;
      }

      if (e.key !== 'Tab') return;
      const lista = focaveis(raiz);
      if (lista.length === 0) {
        e.preventDefault();
        raiz.focus({ preventScroll: true });
        return;
      }
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      const atual = document.activeElement;
      const dentro = atual instanceof Node && raiz.contains(atual);
      if (e.shiftKey) {
        if (!dentro || atual === primeiro || atual === raiz) {
          e.preventDefault();
          ultimo.focus({ preventScroll: true });
        }
      } else if (!dentro || atual === ultimo) {
        e.preventDefault();
        primeiro.focus({ preventScroll: true });
      }
    }

    document.addEventListener('keydown', aoTeclar, true);
    return () => document.removeEventListener('keydown', aoTeclar, true);
  }, [ativo, fechar]);

  if (!montado || !ativo) return null;

  return createPortal(
    <div
      ref={raizRef}
      className={styles.scrim}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        if (e.target === e.currentTarget) fechar();
      }}
    >
      <div
        className={[
          styles.cartao,
          amplo ? styles.amplo : '',
          visivel && !saindo ? styles.visivel : '',
          saindo ? styles.saindo : '',
        ]
          .filter(Boolean)
          .join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className={styles.topo}>
          <button
            type="button"
            className={styles.alca}
            tabIndex={-1}
            aria-hidden="true"
            onClick={fechar}
          >
            <span />
          </button>
          <div className={styles.cabeca}>
            <button type="button" className={styles.voltar} onClick={fechar}>
              <ArrowLeft aria-hidden="true" size={20} />
              Voltar
            </button>
            <h2 id={tituloId} className={styles.titulo}>
              {titulo}
            </h2>
            <button
              type="button"
              className={styles.fechar}
              onClick={fechar}
              aria-label="Fechar"
            >
              <X aria-hidden="true" size={20} />
            </button>
          </div>
        </div>
        <div className={styles.corpo}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
