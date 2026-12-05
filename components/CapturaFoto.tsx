'use client';

import { useRef, useState } from 'react';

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
            style={{
              width: '100%',
              maxHeight: 300,
              objectFit: 'cover',
              borderRadius: 12,
              border: '2px solid var(--border-color)',
            }}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              fontWeight: 600,
            }}
          >
            <span>
              JPEG otimizado ({foto.largura}×{foto.altura}px · {foto.tamanhoKb}{' '}
              KB)
            </span>
            <span style={{ color: '#16a34a', fontWeight: 800 }}>
              EXIF removido
            </span>
          </div>
          <button
            type="button"
            className="btn-secundario"
            onClick={() => inputRef.current?.click()}
            disabled={processando}
          >
            Tirar ou escolher outra foto
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="btn-primario"
          onClick={() => inputRef.current?.click()}
          disabled={processando}
          style={{ padding: '22px 18px', fontSize: '1.05rem' }}
        >
          {processando ? 'Preparando foto...' : '📷 Tirar foto ou escolher da galeria'}
        </button>
      )}

      {erro && (
        <div
          role="alert"
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            border: '1.5px solid #ef4444',
            borderRadius: 8,
            padding: '10px 12px',
            fontSize: '0.86rem',
            fontWeight: 700,
          }}
        >
          {erro}
        </div>
      )}

      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        A foto é reduzida automaticamente no seu celular (máx. 1280 px, sem
        dados EXIF/GPS) e só aparece ao público após validação da equipe.
      </p>
    </div>
  );
}
