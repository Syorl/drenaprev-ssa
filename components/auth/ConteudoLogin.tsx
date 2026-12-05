'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Camera,
  Eye,
  EyeOff,
  MapPin,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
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
        <div className={styles.shellCard}>
          <div className={styles.colContexto}>
            <div className={`${styles.esqueletoLinha} ${styles.esqueletoLabel}`} />
            <div
              className={styles.esqueletoLinha}
              style={{ width: '76%', height: 28 }}
            />
            <div
              className={styles.esqueletoLinha}
              style={{ width: '92%', height: 18 }}
            />
          </div>
          <div className={styles.colForm}>{campos}</div>
        </div>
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

  const blocoLgpd = (
    <div className={styles.lgpdBox}>
      <ShieldCheck size={18} className={styles.lgpdIcon} aria-hidden="true" />
      <p>
        <strong>Privacidade (LGPD):</strong> seu CPF é guardado só como código
        protegido e nunca aparece no mapa nem em relatórios.
      </p>
    </div>
  );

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
        Continuar para o sistema
      </Link>

      {sessaoAtiva.papel === 'cidadao' && (
        <Link href="/meus-relatos" className={styles.btnTonal}>
          Ver meus relatos
        </Link>
      )}

      <button
        type="button"
        className={styles.btnOutline}
        onClick={handleSair}
        disabled={carregando}
      >
        Trocar de conta (Sair)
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
          <div className={styles.avisoInfo} role="status">
            CPF de demonstração do gestor preenchido. Digite a senha para
            entrar.
          </div>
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
        <>
          <div className={styles.divisor}>Demonstração da banca</div>
          <div className={styles.demoGrupo}>
            <button
              type="button"
              className={styles.btnTonal}
              onClick={handleDemoJurado}
              disabled={carregando}
            >
              Entrar como jurado (demonstração)
            </button>
            <button
              type="button"
              className={styles.btnOutline}
              onClick={handleDemoGestor}
              disabled={carregando}
            >
              Entrar como gestor (demonstração)
            </button>
          </div>
        </>
      )}

      {emDialogo && blocoLgpd}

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
          <span className={styles.marcaMini}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/drenaprev-simbolo.svg"
              alt=""
              width={28}
              height={28}
            />
            Acesso com CPF
          </span>
          <h2 className={styles.dialogoTitle}>Entrar no DrenaPrev SSA</h2>
          <p className={styles.dialogoSub}>
            Identifique-se com seu CPF para relatar, acompanhar protocolos ou
            operar o painel da Calçada.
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
        <Link href="/login" className={styles.brand} aria-label="DrenaPrev SSA">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/drenaprev-simbolo.svg"
            alt=""
            width={32}
            height={32}
          />
          <span>
            <strong>DrenaPrev</strong> SSA
          </span>
        </Link>
        <span className={styles.simuladoNota}>
          <span className={styles.simuladoDot} aria-hidden="true" />
          Piloto Calçada · dados simulados
        </span>
      </header>

      <main className={styles.main}>
        <section className={styles.shellCard}>
          <div className={styles.colContexto}>
            <span className={styles.marcaMini}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/drenaprev-simbolo.svg"
                alt=""
                width={32}
                height={32}
              />
              Acesso exclusivo com CPF
            </span>
            <h1 className={styles.title}>Entrar no DrenaPrev SSA</h1>
            <p className={styles.subtitle}>
              Priorização preventiva de bocas de lobo antes da chuva em
              Salvador. Escolha sua credencial para continuar.
            </p>

            <ul className={styles.perfisLista}>
              <li className={styles.perfilItem}>
                <Camera
                  size={17}
                  className={styles.perfilIcon}
                  aria-hidden="true"
                />
                <span>
                  <strong>Cidadão:</strong> envia fotos de bocas de lobo ou
                  ruas alagadas e acompanha cada protocolo.
                </span>
              </li>
              <li className={styles.perfilItem}>
                <MapPin
                  size={17}
                  className={styles.perfilIcon}
                  aria-hidden="true"
                />
                <span>
                  <strong>Gestor:</strong> simula chuva, modera fotos e gera
                  rotas com pontos cobertos e descobertos.
                </span>
              </li>
              <li className={styles.perfilItem}>
                <Wrench
                  size={17}
                  className={styles.perfilIcon}
                  aria-hidden="true"
                />
                <span>
                  <strong>Equipe de campo:</strong> segue a rota ordenada e
                  registra o fechamento com foto do depois.
                </span>
              </li>
            </ul>

            {blocoLgpd}
          </div>

          <div className={styles.colForm}>{mioloFormulario}</div>
        </section>

        <footer className={styles.rodapePagina}>
          <span>Prefeitura Municipal do Salvador · Piloto simulado na Calçada</span>
          <span>Acesso protegido · RNF02 / LGPD</span>
        </footer>
      </main>

      <Snackbar mensagem={snackbar} aoFechar={() => setSnackbar(null)} />
    </div>
  );
}
