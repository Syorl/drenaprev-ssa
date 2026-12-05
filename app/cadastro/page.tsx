import Link from 'next/link';

export default function CadastroPage() {
  return (
    <main className="cidadao-container">
      <header className="cidadao-cabecalho">
        <p className="meta-label">Morador</p>
        <h1>Cadastro</h1>
        <p>
          Crie um acesso com CPF para acompanhar os relatos que você enviar na
          Calçada.
        </p>
      </header>
      <Link href="/login" className="btn-primario" scroll={false}>
        Já tenho acesso
      </Link>
      <Link href="/" className="btn-secundario">
        Voltar ao mapa
      </Link>
    </main>
  );
}
