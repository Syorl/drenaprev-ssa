# Design DrenaPrev SSA — resumo

## Marca
- Símbolo: gota com a grelha de boca de lobo (3 barras; 2 barras na versão de 16 px).
- Arquivos em `public/brand/`: `drenaprev-simbolo.svg`, `-simbolo-negativo.svg`, `-simbolo-16.svg`,
  `-horizontal.svg`, `-horizontal-negativo.svg`, `-icone-app.svg` (fundo cheio, maskable).
- Ícones gerados por `node scripts/gerar-icones.mjs` (sharp): `public/icons/icon-192.png`,
  `icon-512.png`, `icon-maskable-512.png`, `app/apple-icon.png` (180), `app/favicon.ico` (16/32/48).
  `app/icon.svg` = símbolo.

## Tokens (app/globals.css)
| Nome | Hex | Uso |
|---|---|---|
| Baía | `#0b3a53` | marca, cabeçalhos (12:1 com branco) |
| Água | `#0b6e99` | ações e links (5,7:1 com branco) |
| Água clara | `#8fd3f4` | marca em fundo escuro (7,3:1 com Baía) |
| Céu de chuva | `#eef3f6` | fundo |
| Texto | `#10212b` / `#2f434e` / `#4a5b66` | todos AA no fundo |

Semântica do mapa mantida (crítico `#dc2626`, atenção `#ea580c`, controlado `#16a34a`,
reparo `#7c3aed`), com tons `-texto` AA para escrever em cima de fundo claro.

Tipografia: Public Sans (texto e números, zero liso para "0 descobertos" no projetor) e
Atkinson Hyperlegible Mono só nos protocolos (zero cortado, não confunde com O).

## Mobile (360–430 px)
- Barra de ação fixa no rodapé (Voltar / Continuar / Enviar) com `safe-area-inset-bottom`.
- Alvos de toque >= 48 px; pontos do mapa com área de toque de 40 px.
- `viewport-fit=cover`, `interactive-widget=resizes-content` (teclado não cobre o botão do login).
- Sem rolagem horizontal em 360 e 390 px (medido: `scrollWidth == largura`).
- Foco visível em tudo; `scroll-padding` evita foco escondido sob o aviso e a barra.

## PWA
- `app/manifest.ts`: `start_url: /relatar` (quem instala é o cidadão que chegou pelo QR; o
  gestor usa computador/projetor), atalhos "Enviar relato" e "Equipe de campo".
- `public/sw.js`: cache só de `/_next/static`, `/icons`, `/brand` e `/offline.html`; páginas
  sempre da rede; `/api` e outros domínios nunca passam pelo cache.
- Verificado no Edge (CDP): `installabilityErrors: []`, SW ativo e controlando a página,
  e com o servidor derrubado a navegação mostra `offline.html`.

## Painel do gestor (/) — tema escuro com vidro
- Só dentro de `.gestor-shell` (telas do cidadão seguem claras). Fundo azul-petróleo em
  gradiente, cartões translúcidos com blur, cantos de 20–24 px, botões em pílula, ícones lucide.
- `components/painel/NumeroAnimado.tsx` (motion): contagem animada quando o número muda
  (0 → 18 críticos, 6 → 7 descobertos) e pulso no cartão de descobertos. O valor final fica em
  `data-valor` e `aria-label`; os `data-testid` continuam nos mesmos contadores.
- Painel do ponto entra deslizando (AnimatePresence); cartões sobem 3 px no hover; botões
  encolhem 3% no toque. `MotionConfig reducedMotion="user"` + CSS desligam tudo com
  "reduzir movimento".
- Só os tiles do mapa ganham filtro (`saturate .7, brightness .86`); os pontos ficam nítidos.
- Celular (<= 760 px): mapa ocupa a tela, simulador vira folha inferior (alça com
  "Simulador · 40 mm · 1 equipe"), cabeçalho só com ícones, contadores em 3 colunas.
- Conferido depois de cada build: 40 mm + 1 equipe = 18/12/6 (e 2 equipes = 18/18/0).
- Prints: `docs/design/prints/painel/desktop-*.png` e `celular-*.png`.

## Prints
- Antes (produção): `docs/design/prints/antes/`
- Depois 390 px: `docs/design/prints/depois/depois-*.png`
- Depois 360 px: `docs/design/prints/depois-360/`
- Desktop (painel, QR, pitch): `docs/design/prints/depois/desktop-*.png`

## Pendências fora da minha área
- `/campo`: o "DP" do cabeçalho vem de `components/campo/ListaCampo.module.css`; trocar por
  `<img src="/brand/drenaprev-simbolo-negativo.svg">`.
- `/login`: o link "Enviar relato sem cadastro" tem estilo inline azul `#2563eb` e 16 px de
  altura; usar `color: var(--marca-agua-escura)` e `min-height: 44px`.
