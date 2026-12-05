import Link from 'next/link';

/** Barra superior institucional fina azul + filete laranja (só cores, sem marca pública). */
export function BarraTopo() {
  return (
    <div className="barra-topo">
      <span className="barra-topo-desktop">Apoio para ordenar a rotina de limpeza antes da chuva</span>
      <span className="barra-topo-mobile">Ordena a rotina de limpeza</span>
      <span className="barra-topo-desktop">Salvador, BA</span>
      <span className="barra-topo-mobile">Dados simulados</span>
    </div>
  );
}

/** Símbolo + nome do DrenaPrev SSA para o cabeçalho claro. */
export function MarcaLockup({ href = '/relatar' }: { href?: string }) {
  return (
    <Link href={href} className="marca-lockup" aria-label="DrenaPrev SSA">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/drenaprev-simbolo.svg" alt="" width={28} height={28} />
      <span aria-hidden="true">
        <b>DrenaPrev</b> SSA
      </span>
    </Link>
  );
}

/** Cabeçalho das telas do cidadão: barra azul, filete laranja, marca e selo discreto. */
export function CabecalhoCidadao() {
  return (
    <>
      <BarraTopo />
      <header className="cidadao-topo">
        <MarcaLockup />
        <span className="selo-simulado">Dados simulados</span>
      </header>
    </>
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
