'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function FormLoginInterno() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get('next');
  const destino =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//')
      ? rawNext
      : '/gestor/relatos';
  const temDestinoCustomizado = destino !== '/gestor/relatos';

  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [jaLogado, setJaLogado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    async function checar() {
      try {
        const res = await fetch('/api/login', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { gestor?: boolean };
        if (ativo) setJaLogado(Boolean(data.gestor));
      } finally {
        if (ativo) setVerificandoSessao(false);
      }
    }
    checar();
    return () => {
      ativo = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!senha.trim()) {
      setErro('Informe a senha do gestor.');
      return;
    }
    setCarregando(true);
    setErro(null);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senha }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { erro?: string };
        setErro(body.erro || 'Senha incorreta.');
        return;
      }
      router.push(destino);
      router.refresh();
    } catch {
      setErro('Não foi possível conectar ao servidor.');
    } finally {
      setCarregando(false);
    }
  }

  async function handleSair() {
    setCarregando(true);
    try {
      await fetch('/api/login', { method: 'DELETE' });
      setJaLogado(false);
      setSenha('');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="cidadao-page">
      <div className="faixa-simulado">
        <span className="faixa-simulado-tag">
          <span className="faixa-simulado-dot" />
          Dados simulados — piloto Calçada
        </span>
        <Link href="/" style={{ textDecoration: 'underline', fontWeight: 800 }}>
          ← Voltar ao mapa
        </Link>
      </div>

      <main className="cidadao-container" style={{ justifyContent: 'center' }}>
        <section className="cidadao-card">
          <div>
            <div className="meta-label">Área restrita</div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 900, marginTop: 4 }}>
              Acesso do Gestor · DrenaPrev SSA
            </h1>
            <p
              style={{
                fontSize: '0.88rem',
                color: 'var(--text-secondary)',
                marginTop: 6,
              }}
            >
              Para validar relatos recebidos, aprovar fotos antes de ficarem
              públicas e autorizar fechamentos em campo acima de 50 m.
            </p>
          </div>

          {verificandoSessao ? (
            <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              Verificando sessão...
            </p>
          ) : jaLogado ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="alerta-box alerta-coberto">
                ✓ Você já está conectado como gestor.
              </div>
              {temDestinoCustomizado && (
                <Link href={destino} scroll={false} className="btn-primario">
                  {destino.startsWith('/campo')
                    ? 'Voltar para o fechamento em campo'
                    : 'Continuar para a página solicitada'}
                </Link>
              )}
              <Link
                href="/gestor/relatos"
                scroll={false}
                className={
                  temDestinoCustomizado ? 'btn-secundario' : 'btn-primario'
                }
              >
                Ir para triagem de relatos
              </Link>
              <Link href="/" className="btn-secundario">
                Voltar ao mapa da Calçada
              </Link>
              <button
                type="button"
                className="btn-secundario"
                onClick={handleSair}
                disabled={carregando}
              >
                Sair da sessão
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  htmlFor="senha-gestor"
                  style={{ fontSize: '0.88rem', fontWeight: 800 }}
                >
                  Senha do gestor
                </label>
                <input
                  id="senha-gestor"
                  type="password"
                  className="input-texto"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite a senha da equipe"
                  autoComplete="current-password"
                  autoFocus
                  disabled={carregando}
                />
              </div>

              {erro && (
                <div
                  role="alert"
                  style={{
                    background: '#fee2e2',
                    border: '1.5px solid #ef4444',
                    color: '#991b1b',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                  }}
                >
                  {erro}
                </div>
              )}

              <button
                type="submit"
                className="btn-primario"
                disabled={carregando}
              >
                {carregando ? 'Entrando...' : 'Entrar'}
              </button>
            </form>
          )}

          <div
            style={{
              borderTop: '1px solid var(--border-color)',
              paddingTop: 12,
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <span>Morador não precisa de login.</span>
            <Link
              href="/relatar"
              scroll={false}
              style={{ color: '#2563eb', fontWeight: 800, textDecoration: 'underline' }}
            >
              Enviar relato sem cadastro →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="cidadao-page">
          <main className="cidadao-container">
            <div className="cidadao-card">
              <p style={{ fontWeight: 700 }}>Carregando...</p>
            </div>
          </main>
        </div>
      }
    >
      <FormLoginInterno />
    </Suspense>
  );
}
