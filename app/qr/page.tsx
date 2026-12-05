'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';

export default function QrPage() {
  const [urlRelatar, setUrlRelatar] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    const destino = `${window.location.origin}/relatar`;

    QRCode.toDataURL(destino, {
      width: 360,
      margin: 2,
      color: {
        dark: '#0f172a',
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
          style={{ textDecoration: 'underline', fontWeight: 800 }}
        >
          ← Voltar para o painel do gestor
        </Link>
      </div>

      <main className="qr-main">
        <div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
            DrenaPrev SSA · Relato do Cidadão
          </h1>
          <p
            style={{
              fontSize: '1.15rem',
              color: '#cbd5e1',
              marginTop: 8,
              maxWidth: 640,
            }}
          >
            Aponte a câmera do celular para enviar foto de boca de lobo ou rua
            alagada na Calçada — sem cadastro e com protocolo imediato.
          </p>
        </div>

        <div className="qr-card">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="QR Code para abrir a tela de relato do cidadão"
              width={340}
              height={340}
              style={{
                width: '100%',
                maxWidth: 340,
                height: 'auto',
                display: 'block',
              }}
            />
          ) : erro ? (
            <p style={{ color: '#991b1b', fontWeight: 700 }}>{erro}</p>
          ) : (
            <div
              style={{
                width: 320,
                height: 320,
                background: '#e2e8f0',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
              }}
            >
              Gerando QR Code...
            </div>
          )}

          {urlRelatar && (
            <Link href="/relatar" className="qr-url">
              {urlRelatar}
            </Link>
          )}
        </div>

        <p style={{ fontSize: '1rem', fontWeight: 800, color: '#fca5a5' }}>
          ⚠ Não entre na água nem se arrisque pela foto.
        </p>
      </main>
    </div>
  );
}
