'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { TriangleAlert } from 'lucide-react';
import styles from '@/app/qr/qr.module.css';

export function QrProjetor({ emDialogo = false }: { emDialogo?: boolean }) {
  const [urlRelatar, setUrlRelatar] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    const destino = `${window.location.origin}/relatar`;
    setErro(null);
    setQrDataUrl('');

    const estilo = getComputedStyle(document.documentElement);
    const darkToken = estilo.getPropertyValue('--text-primary').trim();
    const lightToken = estilo.getPropertyValue('--bg-surface').trim();
    const corQr =
      /^#[0-9a-fA-F]{3,8}$/.test(darkToken) &&
      /^#[0-9a-fA-F]{3,8}$/.test(lightToken)
        ? { dark: darkToken, light: lightToken }
        : undefined;

    QRCode.toDataURL(destino, {
      width: 720,
      margin: 2,
      ...(corQr ? { color: corQr } : {}),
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
  }, [tentativa]);

  return (
    <div className={emDialogo ? styles.paginaDialogo : styles.page}>
      {!emDialogo && (
        <div className="faixa-simulado">
          <span className="faixa-simulado-tag">
            <span className="faixa-simulado-dot" />
            Dados simulados — piloto Calçada
          </span>
          <Link href="/" className={styles.voltar}>
            Voltar ao painel do gestor
          </Link>
        </div>
      )}

      <main className={styles.main}>
        <Link href="/" className={styles.marca} aria-label="DrenaPrev SSA">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/drenaprev-simbolo.svg"
            alt=""
            width={48}
            height={48}
          />
          <span>
            <b>DrenaPrev</b> SSA
          </span>
        </Link>

        <div className={styles.cabecalho}>
          <h1 className={styles.titulo}>
            Viu boca de lobo entupida ou rua alagada?
          </h1>
          <p className={styles.sub}>
            Aponte a câmera do celular e mande a foto. Sem cadastro, com
            protocolo na hora.
          </p>
        </div>

        <div className={styles.card}>
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="QR Code que abre a tela de relato do cidadão"
              width={420}
              height={420}
            />
          ) : erro ? (
            <div role="alert" className={styles.erro}>
              <p>{erro}</p>
              <button
                type="button"
                className={styles.tentar}
                onClick={() => setTentativa((n) => n + 1)}
              >
                Tentar de novo
              </button>
            </div>
          ) : (
            <div
              className={styles.espera}
              role="status"
              aria-label="Gerando QR Code"
            />
          )}

          {urlRelatar && (
            <Link href="/relatar" className={styles.url}>
              {urlRelatar.replace(/^https?:\/\//, '')}
            </Link>
          )}
        </div>

        <p className={styles.aviso}>
          <TriangleAlert size={22} strokeWidth={1.75} aria-hidden="true" />
          Não entre na água nem se arrisque pela foto.
        </p>
      </main>
    </div>
  );
}
