'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, FileText, LogOut } from 'lucide-react';
import type { Sessao } from '@/lib/tipos';
import { rotuloPapel } from '@/lib/cpf';
import { fazerLogout, obterSessao } from '@/lib/mock-auth';
import styles from './MenuUsuario.module.css';

interface MenuUsuarioProps {
  /** Opcional: evita nova busca quando o servidor já carregou a sessão. */
  sessaoInicial?: Sessao | null;
}

function inicialDe(nome: string): string {
  const limpo = nome.trim();
  return limpo ? limpo[0].toUpperCase() : 'U';
}

function primeiroNome(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  return partes[0] || nome;
}

export function MenuUsuario({ sessaoInicial }: MenuUsuarioProps) {
  const router = useRouter();
  const [sessaoCarregada, setSessaoCarregada] = useState<Sessao | null>(null);
  const [carregou, setCarregou] = useState(false);
  const [deslogou, setDeslogou] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const temInicial = sessaoInicial !== undefined;
  const carregado = temInicial || carregou;
  const sessao = deslogou
    ? null
    : temInicial
      ? sessaoInicial
      : sessaoCarregada;

  useEffect(() => {
    if (temInicial) return;
    let ativo = true;
    async function buscar() {
      try {
        const atual = await obterSessao();
        if (ativo) setSessaoCarregada(atual);
      } finally {
        if (ativo) setCarregou(true);
      }
    }
    buscar();
    return () => {
      ativo = false;
    };
  }, [temInicial]);

  useEffect(() => {
    if (!aberto) return;
    function aoClicarFora(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    }
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === 'Escape') setAberto(false);
    }
    document.addEventListener('mousedown', aoClicarFora);
    document.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      document.removeEventListener('keydown', aoTeclar);
    };
  }, [aberto]);

  async function handleSair() {
    setSaindo(true);
    setAberto(false);
    try {
      await fazerLogout();
      setDeslogou(true);
      setSessaoCarregada(null);
      router.replace('/login');
      router.refresh();
    } finally {
      setSaindo(false);
    }
  }

  if (!carregado) {
    return null;
  }

  if (!sessao) {
    return (
      <div className={styles.root}>
        <Link href="/login" className={styles.btnEntrar}>
          Entrar
        </Link>
      </div>
    );
  }

  const papelTexto = rotuloPapel(sessao.papel);
  const inicial = inicialDe(sessao.nome);

  return (
    <div ref={rootRef} className={styles.root}>
      {/* Desktop: nome, papel e ações diretas em 1 clique */}
      <div className={styles.desktopBar}>
        <div className={styles.userInfo} title={`${sessao.nome} · ${papelTexto}`}>
          <span className={styles.avatar} aria-hidden="true">
            {inicial}
          </span>
          <span className={styles.textoWrap}>
            <span className={styles.nome}>{sessao.nome}</span>
            <span className={styles.papel}>{papelTexto}</span>
          </span>
        </div>

        {sessao.papel === 'cidadao' && (
          <Link href="/meus-relatos" className={styles.btnLink}>
            <FileText size={16} aria-hidden="true" />
            Meus relatos
          </Link>
        )}

        <button
          type="button"
          className={styles.btnSair}
          onClick={handleSair}
          disabled={saindo}
        >
          <LogOut size={16} aria-hidden="true" />
          {saindo ? 'Saindo…' : 'Sair'}
        </button>
      </div>

      {/* Mobile: chip compacto que abre menu sem estourar o cabeçalho */}
      <button
        type="button"
        className={styles.mobileTrigger}
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-haspopup="menu"
        aria-label={`Conta de ${sessao.nome}, ${papelTexto}`}
      >
        <span className={styles.avatar} aria-hidden="true">
          {inicial}
        </span>
        <span className={styles.mobileNome}>{primeiroNome(sessao.nome)}</span>
        <ChevronDown
          size={16}
          className={`${styles.chevron}${aberto ? ` ${styles.chevronAberto}` : ''}`}
          aria-hidden="true"
        />
      </button>

      {aberto && (
        <div className={styles.dropdown} role="menu">
          <div className={styles.dropdownHeader}>
            <span className={styles.dropdownNome}>{sessao.nome}</span>
            <span className={styles.dropdownPapel}>{papelTexto}</span>
          </div>

          {sessao.papel === 'cidadao' && (
            <Link
              href="/meus-relatos"
              role="menuitem"
              className={styles.dropdownItem}
              onClick={() => setAberto(false)}
            >
              <FileText size={17} aria-hidden="true" />
              Meus relatos
            </Link>
          )}

          <button
            type="button"
            role="menuitem"
            className={`${styles.dropdownItem} ${styles.dropdownItemSair}`}
            onClick={handleSair}
            disabled={saindo}
          >
            <LogOut size={17} aria-hidden="true" />
            {saindo ? 'Saindo…' : 'Sair'}
          </button>
        </div>
      )}
    </div>
  );
}
