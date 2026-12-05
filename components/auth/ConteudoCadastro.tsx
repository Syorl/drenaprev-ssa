'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import type { Sessao } from '@/lib/tipos';
import {
  destinoPosLogin,
  formatarCpf,
  limparCpf,
  sanitizarNext,
  validarCpf,
} from '@/lib/cpf';
import { fazerCadastro } from '@/lib/mock-auth';
import { Snackbar } from './Snackbar';
import styles from './auth.module.css';

export interface ConteudoCadastroProps {
  /** Quando true, oculta moldura e cabeçalho de página para renderizar dentro de Dialogo. */
  emDialogo?: boolean;
  /** Callback opcional ao concluir cadastro quando em diálogo. */
  aoConcluir?: (sessao: Sessao) => void;
}

export function EsqueletoCadastro({
  emDialogo = false,
}: {
  emDialogo?: boolean;
}) {
  const campos = (
    <div
      className={styles.esqueletoGrupo}
      aria-busy="true"
      aria-label="Carregando formulário de cadastro"
    >
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoLabel}`} />
      <div className={`${styles.esqueletoLinha} ${styles.esqueletoInput}`} />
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

export function ConteudoCadastro({
  emDialogo = false,
  aoConcluir,
}: ConteudoCadastroProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = sanitizarNext(searchParams.get('next'));
  const hrefLogin = nextParam
    ? `/login?next=${encodeURIComponent(nextParam)}`
    : '/login';

  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [cpfTocado, setCpfTocado] = useState(false);
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [aceiteLgpd, setAceiteLgpd] = useState(false);
  const [tentouEnviar, setTentouEnviar] = useState(false);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const digitosCpf = limparCpf(cpf);
  const cpfValido = validarCpf(digitosCpf);
  const erroCpf =
    ((cpfTocado || tentouEnviar) && digitosCpf.length > 0 && !cpfValido) ||
    (digitosCpf.length === 11 && !cpfValido)
      ? 'CPF inválido. Confira os 11 dígitos.'
      : tentouEnviar && digitosCpf.length === 0
        ? 'Informe seu CPF.'
        : null;

  const erroNome =
    tentouEnviar && nome.trim().length < 2
      ? 'Informe seu nome completo.'
      : null;

  const erroSenha =
    tentouEnviar && senha.length < 6
      ? 'A senha precisa ter pelo menos 6 caracteres.'
      : null;

  const erroAceite =
    tentouEnviar && !aceiteLgpd
      ? 'Marque o aceite de privacidade (LGPD) para criar sua conta.'
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTentouEnviar(true);
    setCpfTocado(true);
    setErro(null);

    if (nome.trim().length < 2) {
      setErro('Informe seu nome completo.');
      return;
    }
    if (!validarCpf(cpf)) {
      setErro('Informe um CPF válido para continuar.');
      return;
    }
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (!aceiteLgpd) {
      setErro('É necessário aceitar o aviso de privacidade (LGPD).');
      return;
    }

    setCarregando(true);
    try {
      const res = await fazerCadastro({
        nome: nome.trim(),
        cpf: digitosCpf,
        senha,
        aceiteLgpd,
      });
      if (!res.ok) {
        setErro(res.erro);
        return;
      }
      setSnackbar('Conta criada com sucesso. Redirecionando…');
      if (aoConcluir) {
        aoConcluir(res.sessao);
        return;
      }
      const destino = destinoPosLogin(res.sessao.papel, nextParam);
      router.replace(destino);
      router.refresh();
    } finally {
      setCarregando(false);
    }
  }

  const formulario = (
    <>
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <div className={styles.field}>
          <label htmlFor="cad-nome" className={styles.label}>
            Nome completo
          </label>
          <input
            id="cad-nome"
            name="nome"
            type="text"
            autoComplete="name"
            placeholder="Seu nome"
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              setErro(null);
            }}
            disabled={carregando}
            aria-invalid={Boolean(erroNome)}
            aria-describedby={erroNome ? 'cad-nome-erro' : undefined}
            className={`${styles.input}${erroNome ? ` ${styles.inputErro}` : ''}`}
          />
          {erroNome && (
            <span id="cad-nome-erro" className={styles.fieldErro}>
              {erroNome}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="cad-cpf" className={styles.label}>
            CPF
          </label>
          <input
            id="cad-cpf"
            name="cpf"
            type="text"
            inputMode="numeric"
            autoComplete="username"
            placeholder="000.000.000-00"
            value={cpf}
            onChange={(e) => {
              setCpf(formatarCpf(e.target.value));
              setErro(null);
            }}
            onBlur={() => setCpfTocado(true)}
            disabled={carregando}
            aria-invalid={Boolean(erroCpf)}
            aria-describedby={erroCpf ? 'cad-cpf-erro' : undefined}
            className={`${styles.input}${erroCpf ? ` ${styles.inputErro}` : ''}`}
            maxLength={14}
          />
          {erroCpf && (
            <span id="cad-cpf-erro" className={styles.fieldErro}>
              {erroCpf}
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="cad-senha" className={styles.label}>
            Senha
          </label>
          <div className={styles.senhaWrap}>
            <input
              id="cad-senha"
              name="senha"
              type={mostrarSenha ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Pelo menos 6 caracteres"
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                setErro(null);
              }}
              disabled={carregando}
              aria-invalid={Boolean(erroSenha)}
              aria-describedby={
                erroSenha ? 'cad-senha-erro' : 'cad-senha-ajuda'
              }
              className={`${styles.input} ${styles.senhaInput}${
                erroSenha ? ` ${styles.inputErro}` : ''
              }`}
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
          {erroSenha ? (
            <span id="cad-senha-erro" className={styles.fieldErro}>
              {erroSenha}
            </span>
          ) : (
            <span id="cad-senha-ajuda" className={styles.fieldAjuda}>
              Mínimo de 6 caracteres.
            </span>
          )}
        </div>

        <div className={styles.field}>
          <label
            htmlFor="cad-lgpd"
            className={`${styles.checkboxLabel}${
              erroAceite ? ` ${styles.checkboxLabelErro}` : ''
            }`}
          >
            <input
              id="cad-lgpd"
              type="checkbox"
              checked={aceiteLgpd}
              onChange={(e) => {
                setAceiteLgpd(e.target.checked);
                setErro(null);
              }}
              disabled={carregando}
            />
            <span>
              Concordo que meu CPF seja guardado só como código protegido e
              nunca apareça no mapa nem em relatórios (LGPD).
            </span>
          </label>
          {erroAceite && (
            <span className={styles.fieldErro}>{erroAceite}</span>
          )}
        </div>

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
          {carregando ? 'Criando conta…' : 'Criar conta'}
        </button>
      </form>

      <div className={styles.cardFooter}>
        <span>Já possui conta?</span>
        <Link href={hrefLogin} className={styles.linkAcao}>
          Entrar
        </Link>
      </div>
    </>
  );

  if (emDialogo) {
    return (
      <div className={styles.dialogoRoot}>
        <div className={styles.dialogoHeader}>
          <h2 className={styles.dialogoTitle}>Criar conta</h2>
          <p className={styles.dialogoSub}>
            Cadastre seu CPF para enviar relatos e acompanhar protocolos.
          </p>
        </div>
        {formulario}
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
            <h1 className={styles.title}>Criar conta</h1>
            <p className={styles.subtitle}>
              Cadastre seu CPF para enviar relatos e acompanhar protocolos.
            </p>
          </div>

          {formulario}
        </section>

        <footer className={styles.rodapePagina}>
          Dados simulados, piloto Calçada
        </footer>
      </main>

      <Snackbar mensagem={snackbar} aoFechar={() => setSnackbar(null)} />
    </div>
  );
}
