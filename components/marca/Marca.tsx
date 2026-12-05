import Link from 'next/link';
import { MenuUsuario } from '@/components/MenuUsuario';

/** Símbolo + nome do DrenaPrev SSA para fundos escuros (cabeçalhos). */
export function MarcaLockup({ href = '/relatar' }: { href?: string }) {
  return (
    <Link href={href} className="marca-lockup" aria-label="DrenaPrev SSA">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/drenaprev-simbolo-negativo.svg" alt="" width={32} height={32} />
      <span aria-hidden="true">
        <b>DrenaPrev</b> SSA
      </span>
    </Link>
  );
}

/** Cabeçalho das telas do cidadão: marca, selo de dados simulados e menu do usuário. */
export function CabecalhoCidadao() {
  return (
    <header className="cidadao-topo">
      <MarcaLockup />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <span className="selo-simulado">Dados simulados</span>
        <MenuUsuario />
      </div>
    </header>
  );
}

export function IconeAlerta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 10v4.5M12 17.4v.1" />
    </svg>
  );
}

/** Aviso fixo obrigatório nas telas de relato. */
export function AvisoSeguranca() {
  return (
    <div className="aviso-seguranca" role="note">
      <IconeAlerta />
      Não entre na água nem se arrisque pela foto.
    </div>
  );
}
