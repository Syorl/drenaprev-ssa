'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { IconeAlerta, MarcaLockup } from '@/components/marca/Marca';

export default function QrPage() {
  const [urlRelatar, setUrlRelatar] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    const destino = `${window.location.origin}/relatar`;

    QRCode.toDataURL(destino, {
      width: 720,
      margin: 2,
      color: {
        dark: '#0b3a53',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((dataUrl) => {
        if (!ativo) return;
        setUrlRelatar(destino);
        setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!ativo) return;
        setUrlRelatar(destino);
        setErro('Não foi possível gerar o QR Code.');
      });

    return () => {
      ativo = false;
    };
  }, []);

  return (
    <div className="qr-page">
      <div className="faixa-simulado">
        <span className="faixa-simulado-tag">
          <span className="faixa-simulado-dot" />
          Dados simulados — piloto Calçada
        </span>
        <Link
          href="/"
          style={{
            textDecoration: 'underline',
            fontWeight: 800,
            minHeight: 44,
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          Voltar ao painel do gestor
        </Link>
      </div>

      <main className="qr-main">
        <div className="qr-marca">
          <MarcaLockup href="/" />
        </div>

        <div className="qr-cabecalho">
          <h1 className="qr-titulo">Viu boca de lobo entupida ou rua alagada?</h1>
          <p className="qr-sub">
            Aponte a câmera do celular e mande a foto. Sem cadastro, com
            protocolo na hora.
          </p>
        </div>

        <div className="qr-card">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="QR Code que abre a tela de relato do cidadão"
              width={360}
              height={360}
            />
          ) : erro ? (
            <p role="alert" style={{ color: 'var(--cor-critico-texto)', fontWeight: 700 }}>
              {erro}
            </p>
          ) : (
            <div
              style={{
                width: '100%',
                maxWidth: 320,
                aspectRatio: '1',
                background: 'var(--marca-ceu-2)',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
              }}
            >
              Gerando QR Code…
            </div>
          )}

          {urlRelatar && (
            <Link href="/relatar" scroll={false} className="qr-url">
              {urlRelatar.replace(/^https?:\/\//, '')}
            </Link>
          )}
        </div>

        <p className="qr-aviso">
          <IconeAlerta />
          Não entre na água nem se arrisque pela foto.
        </p>
      </main>
    </div>
  );
}
