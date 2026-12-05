// Gera os ícones PNG/ICO do app a partir dos SVGs da marca em public/brand.
// Uso: node scripts/gerar-icones.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const simbolo = await readFile('public/brand/drenaprev-simbolo.svg');
const simbolo16 = await readFile('public/brand/drenaprev-simbolo-16.svg');
const iconeApp = await readFile('public/brand/drenaprev-icone-app.svg');

const png = (svg, tamanho) =>
  sharp(svg, { density: 1200 }).resize(tamanho, tamanho).png().toBuffer();

await mkdir('public/icons', { recursive: true });

// PWA: o ícone de app tem fundo cheio e a gota dentro da zona segura,
// então serve tanto como "any" quanto como "maskable".
await writeFile('public/icons/icon-192.png', await png(iconeApp, 192));
await writeFile('public/icons/icon-512.png', await png(iconeApp, 512));
await writeFile('public/icons/icon-maskable-512.png', await png(iconeApp, 512));
// iOS arredonda os cantos sozinho: fundo cheio, sem transparência.
await writeFile('app/apple-icon.png', await png(iconeApp, 180));

// favicon.ico com PNG 16, 32 e 48 embutidos (formato ICO aceita PNG).
const tamanhos = [16, 32, 48];
const imagens = await Promise.all(
  tamanhos.map((t) => png(t === 16 ? simbolo16 : simbolo, t))
);
const cabecalho = Buffer.alloc(6 + 16 * imagens.length);
cabecalho.writeUInt16LE(0, 0);
cabecalho.writeUInt16LE(1, 2);
cabecalho.writeUInt16LE(imagens.length, 4);
let offset = cabecalho.length;
imagens.forEach((img, i) => {
  const base = 6 + 16 * i;
  cabecalho.writeUInt8(tamanhos[i], base);
  cabecalho.writeUInt8(tamanhos[i], base + 1);
  cabecalho.writeUInt16LE(1, base + 4);
  cabecalho.writeUInt16LE(32, base + 6);
  cabecalho.writeUInt32LE(img.length, base + 8);
  cabecalho.writeUInt32LE(offset, base + 12);
  offset += img.length;
});
await writeFile('app/favicon.ico', Buffer.concat([cabecalho, ...imagens]));
console.log('Ícones gerados.');
