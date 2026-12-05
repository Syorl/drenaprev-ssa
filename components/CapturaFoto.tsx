'use client';

import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import styles from '@/app/relatar/superficie.module.css';

const MAX_LADO_PX = 1280;
const QUALIDADE_JPEG = 0.82;

export interface FotoProcessada {
  file: File;
  previewUrl: string;
  largura: number;
  altura: number;
  tamanhoKb: number;
}

interface CapturaFotoProps {
  foto: FotoProcessada | null;
  onChange: (foto: FotoProcessada | null) => void;
}

function redimensionarParaJpeg(arquivo: File): Promise<FotoProcessada> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () =>
        reject(new Error('Arquivo selecionado não é uma imagem válida.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_LADO_PX || height > MAX_LADO_PX) {
          if (width >= height) {
            height = Math.round((height * MAX_LADO_PX) / width);
            width = MAX_LADO_PX;
          } else {
            width = Math.round((width * MAX_LADO_PX) / height);
            height = MAX_LADO_PX;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponível neste navegador.'));
          return;
        }

        // Re-codificar via canvas também remove metadados EXIF/GPS da imagem original
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Falha ao comprimir a foto em JPEG.'));
              return;
            }
            const novoArquivo = new File([blob], 'relato-drenaprev.jpg', {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            const previewUrl = canvas.toDataURL('image/jpeg', QUALIDADE_JPEG);
            resolve({
              file: novoArquivo,
              previewUrl,
              largura: width,
              altura: height,
              tamanhoKb: Math.max(1, Math.round(blob.size / 1024)),
            });
          },
          'image/jpeg',
          QUALIDADE_JPEG
        );
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}

export function CapturaFoto({ foto, onChange }: CapturaFotoProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErro(null);
    setProcessando(true);
    try {
      const processada = await redimensionarParaJpeg(file);
      onChange(processada);
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : 'Erro ao processar a foto.'
      );
    } finally {
      setProcessando(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleArquivo}
        style={{ display: 'none' }}
        aria-label="Tirar ou escolher foto"
      />

      {foto ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={foto.previewUrl}
            alt="Prévia da foto do relato"
            className={styles.previa}
          />
          <div className={styles.metaFoto}>
            <span>
              {foto.largura}×{foto.altura} px, {foto.tamanhoKb} KB
            </span>
            <strong>Localização da foto removida</strong>
          </div>
          <button
            type="button"
            className={styles.btnSecundario}
            onClick={() => inputRef.current?.click()}
            disabled={processando}
          >
            Trocar foto
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`${styles.btnPrimario} ${styles.btnFoto}`}
          onClick={() => inputRef.current?.click()}
          disabled={processando}
          aria-busy={processando}
        >
          <Camera size={22} strokeWidth={1.75} aria-hidden="true" />
          {processando ? 'Preparando a foto…' : 'Tirar foto ou escolher da galeria'}
        </button>
      )}

      {erro && (
        <div role="alert" className={`${styles.alerta} ${styles.alertaErro}`}>
          {erro}
        </div>
      )}

      <p className={styles.texto}>
        A foto é reduzida no seu celular, perde os dados de localização do
        arquivo e só aparece ao público depois de aprovada pela equipe.
      </p>
    </div>
  );
}
