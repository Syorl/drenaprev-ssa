'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';
import styles from './pitch.module.css';

interface SlideQrDemoProps {
  criticosBase: number;
  cobertos1Equipe: number;
  descobertos1Equipe: number;
  descobertosComRelato: number;
  criticosComRelato: number;
}

export function SlideQrDemo({
  criticosBase,
  cobertos1Equipe,
  descobertos1Equipe,
  descobertosComRelato,
  criticosComRelato,
}: SlideQrDemoProps) {
  const [urlRelatar, setUrlRelatar] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    const destino = `${window.location.origin}/relatar`;
    const estilo = getComputedStyle(document.documentElement);
    const escuro = estilo.getPropertyValue('--text-primary').trim() || 'black';
    const claro = estilo.getPropertyValue('--bg-surface').trim() || 'white';

    QRCode.toDataURL(destino, {
      width: 520,
      margin: 2,
      color: {
        dark: escuro,
        light: claro,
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
    <div className={styles.slideInner}>
      <h1 className={`${styles.headline} ${styles.headlineWide}`}>
        Veja no mapa — e envie um relato agora.
      </h1>

      <div className={styles.demoLayout}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ol className={styles.stepList}>
            <li className={styles.stepItem}>
              <span className={styles.stepBadge}>1</span>
              <span>
                <strong>Previsão real (Open-Meteo)</strong> na abertura e simulação de{' '}
                <strong>40 mm/24h</strong>: <strong>{criticosBase} críticos</strong> na
                Calçada (com 0 mm, nenhum vermelho).
              </span>
            </li>
            <li className={styles.stepItem}>
              <span className={styles.stepBadge}>2</span>
              <span>
                Com <strong>1 equipe</strong> (capacidade 12):{' '}
                <strong>{cobertos1Equipe} cobertos</strong> na rota e{' '}
                <strong className={styles.accentRed}>
                  {descobertos1Equipe} descobertos
                </strong>{' '}
                em destaque no mapa.
              </span>
            </li>
            <li className={styles.stepItem}>
              <span className={styles.stepBadge}>3</span>
              <span>
                Toque em <strong>Entrar como jurado (demonstração)</strong>, depois
                no <strong>Ponto 17</strong> e escolha <strong>lixo</strong>: nota sobe
                de <strong>60 → 75</strong> e descobertos passam para{' '}
                <strong className={styles.accentRed}>{descobertosComRelato}</strong>.
              </span>
            </li>
            <li className={styles.stepItem}>
              <span className={styles.stepBadge}>4</span>
              <span>
                Simulação de <strong>+1 equipe (2 equipes)</strong>: todos os{' '}
                <strong className={styles.accentGreen}>
                  {criticosComRelato} críticos cobertos
                </strong>
                , 0 descobertos.
              </span>
            </li>
          </ol>

          <div className={styles.actionRow}>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnPrimary}
            >
              Abrir mapa do gestor (/)
              <ExternalLink size={18} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link
              href="/qr"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.btnSecondary}
            >
              QR em tela cheia (/qr)
              <ExternalLink size={18} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className={styles.qrPanel}>
          <div className={styles.qrTitle}>Aponte a câmera para relatar</div>
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="QR Code para abrir /relatar no celular"
              width={430}
              height={430}
              className={styles.qrImage}
            />
          ) : erro ? (
            <p className={styles.erroQr}>{erro}</p>
          ) : (
            <div className={styles.qrPlaceholder}>Gerando QR...</div>
          )}

          <p className={styles.qrInstrucao}>Entre com o CPF de demonstração</p>
          <p className={styles.qrBotaoDemo}>Entrar como jurado (demonstração)</p>

          {urlRelatar && (
            <Link
              href="/relatar"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.qrUrl}
            >
              {urlRelatar}
            </Link>
          )}

          <div className={styles.qrWarning}>
            Não entre na água nem se arrisque pela foto.
          </div>
        </div>
      </div>
    </div>
  );
}
