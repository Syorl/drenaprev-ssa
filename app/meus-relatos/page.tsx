import Link from 'next/link';

export default function MeusRelatosPage() {
  return (
    <main className="cidadao-container">
      <header className="cidadao-cabecalho">
        <p className="meta-label">Morador</p>
        <h1>Meus relatos</h1>
        <p>
          Os protocolos que você enviar com seu acesso aparecem nesta lista.
        </p>
      </header>
      <Link href="/relatar" className="btn-primario" scroll={false}>
        Enviar relato
      </Link>
      <Link href="/" className="btn-secundario">
        Voltar ao mapa
      </Link>
    </main>
  );
}
