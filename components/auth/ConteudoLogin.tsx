'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import type { Sessao } from '@/lib/tipos';
import {
  CPF_DEMO_GESTOR,
  destinoPosLogin,
  formatarCpf,
  limparCpf,
  rotuloPapel,
  sanitizarNext,
  validarCpf,
} from '@/lib/cpf';
import {
  entrarDemo,
  fazerLogin,
  fazerLogout,
  obterSessao,
} from '@/lib/mock-auth';
import { Snackbar } from './Snackbar';
import styles from './auth.module.css';

export interface ConteudoLoginProps {
  /** Exibe os botões de demonstração quando DEMO_MODE=1 no servidor. */
  demoMode?: boolean;
  /** CPF de demonstração preenchido pelo botão de gestor (senha continua sendo pedida). */
  cpfDemoGestor?: string;
  /** Quando true, oculta moldura e cabeçalho de página para renderizar dentro de Dialogo. */
  emDialogo?: boolean;
  /** Callback opcional ao concluir login quando em diálogo. */
  aoConcluir?: (sessao: Sessao) => void;
}

export function EsqueletoLogin({ emDialogo = false }: { emDialogo?: boolean }) {
  const campos = (
    <div
      className={styles.esqueletoGrupo}
      aria-busy="true"
      aria-label="Carregando formulário de acesso"
    >
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoLabel}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoInput}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoLabel}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoInput}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoBotao}`} />
    </div>
  );

  if (emDialogo) {
    return <div className={styles.dialogoRoot}>{campos}</div>;
  }

  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.formShell}>{campos}</div>
      </main>
    </div>
  );
}

export function ConteudoLogin({
  demoMode = false,
  cpfDemoGestor = CPF_DEMO_GESTOR,
  emDialogo = false,
  aoConcluir,
}: ConteudoLoginProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = sanitizarNext(searchParams.get('next'));
  const hrefCadastro = nextParam
    ? `/cadastro?next=${encodeURIComponent(nextParam)}`
    : '/cadastro';

  const senhaRef = useRef<HTMLInputElement>(null);

  const [cpf, setCpf] = useState('');
  const [cpfTocado, setCpfTocado] = useState(false);
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [dicaGestor, setDicaGestor] = useState(false);

  const [sessaoAtiva, setSessaoAtiva] = useState<Sessao | null>(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [erroSessao, setErroSessao] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const digitosCpf = limparCpf(cpf);
  const cpfValido = validarCpf(digitosCpf);
  const erroCpf =
    (cpfTocado && digitosCpf.length > 0 && !cpfValido) ||
    (digitosCpf.length === 11 && !cpfValido)
      ? 'CPF inválido. Confira os 11 dígitos.'
      : null;

  const checarSessao = useCallback(async () => {
    setVerificandoSessao(true);
    setErroSessao(false);
    try {
      const sessao = await obterSessao();
      setSessaoAtiva(sessao);
    } catch {
      setErroSessao(true);
    } finally {
      setVerificandoSessao(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;
    async function iniciar() {
      try {
        const sessao = await obterSessao();
        if (ativo) setSessaoAtiva(sessao);
      } catch {
        if (ativo) setErroSessao(true);
      } finally {
        if (ativo) setVerificandoSessao(false);
      }
    }
    void iniciar();
    return () => {
      ativo = false;
    };
  }, []);

  function concluirAcesso(sessao: Sessao) {
    setSnackbar('Acesso confirmado. Abrindo o sistema…');
    if (aoConcluir) {
      aoConcluir(sessao);
      return;
    }
    const destino = destinoPosLogin(sessao.papel, nextParam);
    router.replace(destino);
    router.refresh();
  }

  function handleCpfChange(valor: string) {
    setCpf(formatarCpf(valor));
    setDicaGestor(false);
    setErro(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCpfTocado(true);
    setErro(null);

    if (!validarCpf(cpf)) {
      setErro('Informe um CPF válido para entrar.');
      return;
    }
    if (!senha.trim()) {
      setErro('Informe sua senha.');
      senhaRef.current?.focus();
      return;
    }

    setCarregando(true);
    try {
      const res = await fazerLogin({ cpf: digitosCpf, senha });
      if (!res.ok) {
        setErro(res.erro);
        return;
      }
      concluirAcesso(res.sessao);
    } finally {
      setCarregando(false);
    }
  }

  async function handleDemoJurado() {
    setCarregando(true);
    setErro(null);
    setDicaGestor(false);
    try {
      const res = await entrarDemo('cidadao');
      if (!res.ok) {
        setErro(res.erro);
        return;
      }
      concluirAcesso(res.sessao);
    } finally {
      setCarregando(false);
    }
  }

  function handleDemoGestor() {
    setCpf(formatarCpf(cpfDemoGestor));
    setCpfTocado(true);
    setSenha('');
    setErro(null);
    setDicaGestor(true);
    setSnackbar('CPF do gestor preenchido. Digite a senha para entrar.');
    senhaRef.current?.focus();
  }

  async function handleSair() {
    setCarregando(true);
    try {
      await fazerLogout();
      setSessaoAtiva(null);
      setSenha('');
      setSnackbar('Você saiu da sua conta.');
    } finally {
      setCarregando(false);
    }
  }

  const mioloFormulario = verificandoSessao ? (
    <div
      className={styles.esqueletoGrupo}
      aria-busy="true"
      aria-label="Verificando sua sessão"
    >
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoLabel}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoInput}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoLabel}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoInput}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoBotao}`} />
    </div>
  ) : erroSessao ? (
    <div role="alert" className={styles.alertaErro}>
      <span>Não foi possível conferir sua sessão agora.</span>
      <button
        type="button"
        className={styles.btnTentarInline}
        onClick={() => void checarSessao()}
      >
        Tentar de novo
      </button>
    </div>
  ) : sessaoAtiva ? (
    <div className={styles.sessaoAtiva}>
      <div className={styles.sessaoResumo}>
        <span className={styles.sessaoNome}>{sessaoAtiva.nome}</span>
        <span className={styles.sessaoPapel}>
          Conectado como {rotuloPapel(sessaoAtiva.papel)}
        </span>
      </div>

      <Link
        href={destinoPosLogin(sessaoAtiva.papel, nextParam)}
        className={styles.btnPrimary}
      >
        Continuar
      </Link>

      {sessaoAtiva.papel === 'cidadao' && (
        <Link href="/meus-relatos" className={styles.btnSecundario}>
          Meus relatos
        </Link>
      )}

      <button
        type="button"
        className={styles.btnTexto}
        onClick={handleSair}
        disabled={carregando}
      >
        Sair da conta
      </button>
    </div>
  ) : (
    <>
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <div className={styles.field}>
          <label htmlFor="login-cpf" className={styles.label}>
            CPF
          </label>
          <input
            id="login-cpf"
            name="cpf"
            type="text"
            inputMode="numeric"
            autoComplete="username"
            placeholder="000.000.000-00"
            value={cpf}
            onChange={(e) => handleCpfChange(e.target.value)}
            onBlur={() => setCpfTocado(true)}
            disabled={carregando}
            aria-invalid={Boolean(erroCpf)}
            aria-describedby={erroCpf ? 'login-cpf-erro' : undefined}
            className={`${styles.input}${erroCpf ? ` ${styles.inputErro}` : ''}`}
            maxLength={14}
          />
          {erroCpf && (
            <span id="login-cpf-erro" className={styles.fieldErro}>
              {erroCpf}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="login-senha" className={styles.label}>
            Senha
          </label>
          <div className={styles.senhaWrap}>
            <input
              ref={senhaRef}
              id="login-senha"
              name="senha"
              type={mostrarSenha ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                setErro(null);
              }}
              disabled={carregando}
              className={`${styles.input} ${styles.senhaInput}`}
            />
            <button
              type="button"
              className={styles.senhaToggle}
              onClick={() => setMostrarSenha((v) => !v)}
              aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              disabled={carregando}
            >
              {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {dicaGestor && (
          <p className={styles.avisoInfo} role="status">
            CPF do gestor preenchido. Digite a senha para entrar.
          </p>
        )}

        {erro && (
          <div role="alert" className={styles.alertaErro}>
            <span>{erro}</span>
          </div>
        )}

        <button
          type="submit"
          className={styles.btnPrimary}
          disabled={carregando}
        >
          {carregando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      {demoMode && (
        <div className={styles.demoSecao}>
          <span className={styles.demoTitulo}>Demonstração</span>
          <div className={styles.demoGrupo}>
            <button
              type="button"
              className={styles.btnSecundario}
              onClick={handleDemoJurado}
              disabled={carregando}
            >
              Entrar como jurado (demonstração)
            </button>
            <button
              type="button"
              className={styles.btnTexto}
              onClick={handleDemoGestor}
              disabled={carregando}
            >
              Entrar como gestor (demonstração)
            </button>
          </div>
        </div>
      )}

      <p className={styles.lgpdTexto}>
        LGPD: seu CPF é guardado só como código protegido e nunca aparece no
        mapa nem em relatórios.
      </p>

      <div className={styles.cardFooter}>
        <span>Ainda não tem conta?</span>
        <Link href={hrefCadastro} className={styles.linkAcao}>
          Criar conta
        </Link>
      </div>
    </>
  );

  if (emDialogo) {
    return (
      <div className={styles.dialogoRoot}>
        <div className={styles.dialogoHeader}>
          <h2 className={styles.dialogoTitle}>Entrar</h2>
          <p className={styles.dialogoSub}>
            Use seu CPF para acessar o DrenaPrev SSA.
          </p>
        </div>
        {mioloFormulario}
        <Snackbar mensagem={snackbar} aoFechar={() => setSnackbar(null)} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/login" className={styles.brand}>
          DrenaPrev SSA
        </Link>
      </header>

      <main className={styles.main}>
        <section className={styles.formShell}>
          <div className={styles.header}>
            <h1 className={styles.title}>Entrar</h1>
            <p className={styles.subtitle}>
              Use seu CPF para acessar o DrenaPrev SSA.
            </p>
          </div>

          {mioloFormulario}
        </section>

        <footer className={styles.rodapePagina}>
          Dados simulados, piloto Calçada
        </footer>
      </main>

      <Snackbar mensagem={snackbar} aoFechar={() => setSnackbar(null)} />
    </div>
  );
}
