# DrenaPrev SSA — redesign minimalista

Diretor de design: Claude (Opus). Base: produção em https://drenaprev-ssa.vercel.app, 05/12 madrugada.
Prints de antes em `antes/`, mocks em `direcao-N.html` e `direcao-N-{1366,390}.png`.
Skills usadas: anti-slop (visual-taste e vectorlab), frontend-design, spacing, typography.

**Intocável:** números, regras de negócio e textos da demo.

> **ATUALIZAÇÃO 02h (pedido do usuário):** as cores passam a ser a paleta Codesal da seção 0 abaixo,
> **inclusive as 4 de status**. A seção 0 manda sobre qualquer hex citado nas seções 2 a 5.
> As regras minimalistas (sem sombra, raio ≤ 8, sem ícone decorativo, pesos 400/500/600) continuam.

## 0. Paleta Codesal (P1, prazo 02h50)

**Só cores.** Nada de brasão, logotipo, nome ou selo da Prefeitura ou da Codesal. É uma proposta nossa e não pode parecer site oficial.

### Tokens (`app/globals.css`, dono: design-gmail)
```css
:root {
  /* superfície */
  --bg-app: #F4F6F8;  --bg-surface: #FFFFFF;  --bg-subtle: #F4F6F8;  --bg-header: #FFFFFF;
  --text-primary: #1F2937;  --text-secondary: #526071;  --text-muted: #6E757C;
  --border-color: #D8E0EA;
  /* ação */
  --marca-agua: #0B5FA8;  --marca-agua-escura: #084B85;  --foco: #0B5FA8;
  --marca-ciano: #008CC9;             /* secundária: borda, área alagada, ícone. NÃO como texto pequeno (3,6:1) */
  --nav-ativa-bg: #0B5FA8;  --nav-ativa-texto: #FFFFFF;
  /* laranja: SÓ filete e botão "Enviar relato" */
  --marca-laranja: #F26522;
  --compose-bg: #F26522;  --compose-texto: #1F2937;   /* branco sobre #F26522 dá 3:1 e reprova; #1F2937 dá ~4,8:1 */
  /* barra institucional */
  --barra-topo-bg: #0B5FA8;  --barra-topo-texto: #FFFFFF;  --filete: 3px solid #F26522;

  /* STATUS (todo o app) */
  --cor-critico: #C62828;    --cor-critico-bg: #FDECEA;    --cor-critico-border: #F3C1BD;    --cor-critico-texto: #C62828;
  --cor-atencao: #D97706;    --cor-atencao-bg: #FEF3E2;    --cor-atencao-border: #F8D9A8;    --cor-atencao-texto: #92400E; /* #D97706 como texto dá 3,2:1 */
  --cor-controlado: #2E7D32; --cor-controlado-bg: #E8F3E9; --cor-controlado-border: #C3E0C5; --cor-controlado-texto: #2E7D32;
  --cor-reparo: #6A1B9A;     --cor-reparo-bg: #F3E8F8;     --cor-reparo-border: #DCC2EA;     --cor-reparo-texto: #6A1B9A;
  --cor-verificar: #008CC9;
  --cor-equipe-1: #0B5FA8;  --cor-equipe-2: #2E7D32;  --cor-equipe-3: #6A1B9A;
  --cor-descoberto-anel: #1F2937;
}
```
Sombra, raio e pesos: os da seção 3. Fonte Public Sans continua.

### Mapa (`components/MapaLeaflet.tsx`, dono: design-gmail)
- Tiles CartoDB Positron: `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png`, `subdomains: 'abcd'`, atribuição `© OpenStreetMap © CARTO`.
- Marcadores com borda branca 2 px nas 4 cores de status. Descoberto: anel externo tracejado `#1F2937` (some o "!" vermelho).
- Rota `#0B5FA8`, 4 px. Rua alagada: preenchimento `rgba(0,140,201,.22)`, borda `#008CC9`.
- Legenda: os 4 status + "Descoberto" com o anel tracejado. Uma linha, sem sombra.

### Hex antigos a caçar (cada dono nos SEUS arquivos)
`git grep -niE "d93025|e37400|8a4b00|188038|9334e6|0b57d0|0842a0|d3e3fd|c2e7ff|041e49|f6f8fc" -- app components`
Trocar pelo token (`var(--cor-...)`), nunca por outro hex solto.

### Limpeza de texto
- Cabeçalho: "DrenaPrev SSA", "Piloto Calçada" e selo discreto "Dados simulados" (texto 12px `#526071`, borda 1px). Sem slogan, sem frase longa.
- Sem "·", "—", "→" e parênteses em botões: "QR Code (Projetor)" vira "QR Code"; "Chuva prevista (24h)" vira "Chuva em 24h"; "+1 equipe (simular 2 equipes)" vira "Simular +1 equipe".
- Monograma "DP" e gota atual dão lugar a um ícone SVG simples de gota/drenagem em `public/brand/` (traço `#0B5FA8`, sem texto).
- Curva de equipes: tabela compacta `Equipes | Cobertos | Descobertos`, números alinhados à direita, linha 1px.
- Enquanto calcula, mostrar "Calculando cobertura…" no lugar do número, nunca "0 descobertos" provisório.
- Tirar botões redundantes (ex.: "Atualizar" duplicado, "+1 equipe" quando a tabela já permite clicar na linha).

### Quem faz o quê (P1 até 02h50)
| Dono | Itens |
|---|---|
| design-gmail | tokens acima em `app/globals.css`; barra azul + filete laranja + cabeçalho limpo (`app/page.tsx`, `Marca.tsx`); ícone SVG em `public/brand/`; `MapaLeaflet.tsx` (tiles, marcadores, rota, alagamento, legenda); `Simulador.tsx` curva em tabela + "Calculando cobertura…"; hex antigos no painel, Ponto, gestor e relatório |
| gmail-cidadao | botão "Enviar relato" laranja (`var(--compose-bg)` / `var(--compose-texto)`) em /relatar e onde aparecer; cores de status no /campo (`ListaCampo`, `FechamentoCampo`) e /protocolo via tokens; caçar hex antigos |
| gmail-pitch | cores de status e azul novos no /pitch (`components/pitch/*`), só por token; laranja só se for o filete |
| modais, auth-front | herdam os tokens; só caçar hex antigos nos seus arquivos e confirmar que nada ficou azul Gmail |

## 1. Revisão: o que ainda soa "feito por IA"

| Tela | Sinal | Onde |
|---|---|---|
| Painel `/` | 3 cartões de KPI com ícone + subtítulo + número colorido, ao lado de 3 pílulas de contagem: 6 caixas para 6 números | `components/Contadores.tsx` |
| Painel `/` | Barra lateral é uma pilha de caixas: botão pílula azul-claro, caixa da maré, pílulas de equipe com subtítulo, "Impacto de reforço" com 3 linhas pílula verde/vermelha | `components/Simulador.tsx`, `components/PainelGestor.tsx` |
| Painel `/` | Ícone decorativo em todo rótulo (nuvem, pessoas, escudo, camadas) | `Simulador.tsx`, `Contadores.tsx` |
| Painel `/` | Subtítulo-slogan no cabeçalho ("A chuva tem previsão, então…") + faixa amarela com segunda frase longa | `app/page.tsx`, `Marca.tsx` |
| Painel `/` | Legenda com 6 itens, 2 deles vermelhos ("Descoberto (!)") | `components/MapaLeaflet.tsx` |
| Ponto 17 | Pílula "Atenção" + "Ponto #17" + título "Ponto 17" (rótulo repetido); barra de progresso; 4 mini-cartões de fator; lista "Por que esta nota?" repete os mesmos 4 fatores com borda azul à esquerda; mais 2 cartões abaixo | `components/PainelPonto.tsx` |
| /relatar | Cartão dentro de cartão (opções dentro de caixa branca), ícone em círculo cinza, chevron em cada linha | `components/cidadao/Relatar.tsx`, `app/relatar/superficie.module.css` |
| /login | Rótulo "Área restrita" acima do título; parágrafo de 2 linhas; "→" no link | `app/login/page.tsx` |
| /gestor/relatos | Cartões com borda vermelha, pílula "Foto pública" sobre a foto, pílula de status, 3 botões coloridos pastel por cartão, placeholders cinza gigantes "Sem foto anexada" | `components/gestor/Relatos.tsx` |
| /campo | Círculo vermelho com "#9" + rótulo "Crítico" + "Nota 85" em vermelho: 3 sinais para a mesma coisa; 2 botões pílula no topo | `components/campo/ListaCampo.tsx` |
| /relatorio | Botão azul de largura total; 3 KPIs em cartões cheios (um vinho escuro), MAIÚSCULAS espaçadas em todo rótulo, barra azul à esquerda dos títulos | `components/campo/RelatorioImprimivel.*`, `components/relatorio/RelatorioConteudo.tsx` |
| /pitch | Rótulo "01 · O problema" acima do título; 3 cartões iguais com rótulo azul pequeno; 1 cartão rosado; pílula amarela no topo | `components/pitch/*` |
| Global | Roboto + Material 3 = "cara de Gmail"; raio 12–16px em tudo; sombra em cartões; pílulas em tudo (55 ocorrências de `rounded-full`/999) | `app/globals.css`, `app/layout.tsx` |

## 2. Brainstorm: 3 direções

### Direção 1 — O mapa é a tela, o resto sussurra (ESCOLHIDA)
- **Paleta:** branco `#ffffff`, texto `#1b1f24`, texto 2 `#5b6470`, linha `#e4e7eb`; destaque único `#0b57d0` (só ação, foco, rota). Status intocados.
- **Tipo:** Public Sans 400/500/600 (fonte de serviço público, sai da cara de Gmail). Números grandes 28px/600 no topo, 48px na nota do ponto.
- **Espaço:** grade de 8; seções separadas por 32px de ar, não por caixas. Raio 6px controle / 8px painel flutuante. Zero sombra; 1px de linha.
- **Remove:** cartões de KPI, ícones de rótulo, pílulas de contagem, slogan, caixas da lateral, legenda com 6 itens.
- Mock: `direcao-1.html`.

### Direção 2 — Editorial, a frase é o painel
- Fundo `#fbfbfa`, serifa Source Serif 4 no título: "Com 40 mm de chuva, 18 bocas de lobo precisam de limpeza antes." Mapa à direita, controles como linhas de texto.
- Bonito no projetor, mas reescreve textos da demo (proibido) e o título muda a cada clique no slider. Mock: `direcao-2.html`.

### Direção 3 — Ferramenta de operação, densa e calma
- IBM Plex Sans 14px, barra de 48px com controles em linha, tabela ordenada com a rota à esquerda.
- Ótima para o gestor, fraca no projetor (14px some de longe) e no celular. Mock: `direcao-3.html`.

### Por que a 1
- **Projetor:** os 3 números do topo ficam a 28px/600 em cor de status; o mapa ganha toda a largura que os cartões ocupavam.
- **Demo de 3 min:** não muda nenhum fluxo nem texto da demo; só tira camadas. Slider, equipes e Ponto 17 continuam onde estão.
- **Celular:** cabeçalho de 2 linhas + mapa + folha de controles (já é o padrão atual da folha inferior).
- **Status preservados:** são as únicas cores além do azul de ação. Da direção 3 aproveitamos as linhas finas da lista de rota.

## 3. Tokens finais (`app/globals.css`)

```css
:root {
  --bg-app: #ffffff;  --bg-surface: #ffffff;  --bg-subtle: #f5f6f7;  --bg-header: #ffffff;
  --text-primary: #1b1f24;  --text-secondary: #5b6470;  --text-muted: #5b6470;
  --border-color: #e4e7eb;
  --marca-agua: #0b57d0;  --foco: #0b57d0;
  --nav-ativa-bg: #1b1f24;  --nav-ativa-texto: #ffffff;   /* segmento ativo: preto, não azul-claro */
  --compose-bg: #0b57d0;                                  /* "Enviar relato": azul cheio, texto branco */
  --shadow-sm: none;  --shadow-md: none;  --shadow-lg: 0 2px 8px rgba(27,31,36,.08); /* só painel flutuante */
  --radius-sm: 6px;  --radius-md: 8px;  --radius-lg: 8px;
  /* status: NÃO mexer em --cor-critico/atencao/controlado/reparo e seus -bg/-texto */
}
body { font-family: "Public Sans", system-ui, sans-serif; font-size: 16px; line-height: 1.5; }
/* pesos: 400 / 500 / 600. Nada de 700. Tamanhos: 12 meta, 14 secundário, 16 corpo, 20 título, 28 KPI, 48 nota do ponto. */
```
Espaços: 4, 8, 12, 16, 24, 32, 48.

## 4. Mudanças por tela

P1 = cabe até 02h50. P2 = só se sobrar tempo. Uma tela por commit.

### design-gmail (tokens, layout, `/`, Ponto, /gestor/relatos, /relatorio)
| # | Arquivo | Mudança | P |
|---|---|---|---|
| 1 | `app/globals.css` | Aplicar os tokens da seção 3 (sem tocar nas cores de status) | P1 |
| 2 | `app/layout.tsx` | Trocar `Roboto` por `Public_Sans` (pesos 400/500/600) em `--font-texto`. Manter Atkinson nos protocolos | P1 |
| 3 | `components/Contadores.tsx` | Tirar cartões, ícones e subtítulos. Fica número 28px/600 + palavra 14px cinza: "18 críticos", "12 cobertos", "6 descobertos". Remover as pílulas Atenção/Controlados/Reparo (a legenda do mapa já diz) | P1 |
| 4 | `app/page.tsx` / `Marca.tsx` | Tirar o slogan abaixo do nome. Faixa "Dados simulados" vira texto 12px no pé da lateral (manter o aviso, só sem faixa amarela) | P1 |
| 5 | `components/Simulador.tsx` | Sem ícones nos rótulos. Equipes: controle segmentado 1/2/3 com linha 1px, ativo preto (tirar "12 pontos" de baixo; a capacidade fica num texto 14px ao lado do rótulo). Maré: só rótulo + checkbox, sem caixa. Botões 0/20/40/60 e "Usar previsão" como texto 14px, sem fundo | P1 |
| 6 | `components/Simulador.tsx` / `PainelGestor.tsx` | "Impacto de reforço": uma frase + um botão de texto; trocar as 3 linhas pílula por linhas simples com 1px entre elas | P1 |
| 7 | `components/MapaLeaflet.tsx` | Legenda: os 4 status + "! descoberto" em texto cinza, uma linha, fundo branco sem sombra. "Verificar (rua alagada ≤100m)" vira só "Verificar" | P1 |
| 8 | `components/PainelPonto.tsx` | Topo: rua 14px cinza, "Ponto 17" 20px/600, nota 48px na cor do status, "Atenção" em texto 14px (sem pílula, sem "Ponto #17"). Tirar barra de progresso e os 4 mini-cartões; fatores viram lista `rua … +35` com linha 1px. Remover a repetição em "Por que esta nota?" (deixar só a frase explicativa de cada fator, se houver) | P1 |
| 9 | `components/gestor/Relatos.tsx` | Filtros como abas de texto com sublinhado. Cartão sem borda colorida; status em texto colorido 14px. Botões: "Validar" azul cheio, "Invalidar" texto, "Ocultar foto" texto. "Sem foto anexada": altura 48px, não 190px | P1 |
| 10 | `components/campo/RelatorioImprimivel.*`, `RelatorioConteudo.tsx` | Rótulos em caixa normal (sem MAIÚSCULAS espaçadas), tirar barra azul dos títulos, KPIs como número + texto sem fundo cheio. Botão imprimir com largura do conteúdo | P2 |
| 11 | `app/page.module.css` | Zerar sombras e raio >8 que restarem no painel | P2 |

### gmail-cidadao (`/relatar`, `/protocolo`, `/qr`, `/campo`)
| # | Arquivo | Mudança | P |
|---|---|---|---|
| 1 | `components/cidadao/Relatar.tsx`, `app/relatar/superficie.module.css` | Tirar o cartão externo: opções como lista com linha 1px, sem fundo cinza. Ícone sem círculo (24px, cor do texto). Manter a faixa de segurança "Não entre na água" (é função, não enfeite) | P1 |
| 2 | `components/campo/ListaCampo.tsx` + `.module.css` | Por linha: bolinha 10px na cor do status + "Ponto 9" + rua; nota à direita em texto normal. Tirar o círculo com "#9" e o rótulo "Crítico" repetido. Topo: links de texto "Relatório" e "Mapa", sem pílulas | P1 |
| 3 | `components/cidadao/Protocolo.tsx` | Código do protocolo grande (Atkinson), status em texto; sem cartões aninhados nem pílulas | P1 |
| 4 | `app/qr/*`, `components/qr/QrProjetor.tsx` | Só QR + uma linha de instrução; tirar moldura/sombra | P2 |
| 5 | `components/campo/FechamentoCampo.*` | Mesma regra: sem sombra, raio 8, botões cheios só na ação principal | P2 |

### auth-front (`/login`, `/cadastro`, `/meus-relatos`)
| # | Arquivo | Mudança | P |
|---|---|---|---|
| 1 | `app/login/page.tsx` | Tirar "Área restrita". Título "Entrar como gestor" 20px. Uma linha de apoio no máx. Sem cartão: formulário direto sobre o fundo branco, largura 360px. Link "Enviar relato sem cadastro" sem "→" | P1 |
| 2 | `/cadastro`, `/meus-relatos` | Mesmas regras: sem cartão em volta do formulário, sem pílulas de status (texto colorido), sem "→" | P1 |

### gmail-pitch (`/pitch`)
| # | Arquivo | Mudança | P |
|---|---|---|---|
| 1 | `components/pitch/pitch.module.css` + slides | Tirar o rótulo "01 · …" acima do título (a contagem 1/8 já está embaixo). Os 3 cartões viram 3 colunas de texto separadas por ar, sem borda; nada de cartão rosado: só o título da coluna em vermelho crítico se precisar destacar | P1 |
| 2 | `components/pitch/PitchDeck.tsx` | Pílula "Dados simulados" vira texto 14px cinza. Barra de baixo: só "1 / 8", "Anterior", "Próximo" (atalhos F/Q continuam funcionando, sem botão) | P1 |
| 3 | slides | Título 48–56px/600 para projetor, corpo 24px | P2 |

### modais (diálogos/popups)
| # | Arquivo | Mudança | P |
|---|---|---|---|
| 1 | `app/@modal/*`, `components/ui/PaginaSobreMapa.*` | Superfície branca opaca, 1px de borda, raio 8, sombra `--shadow-lg` só aqui; fundo esmaecido sem blur. Título 20px/600; um botão cheio (ação), o resto texto | P1 |
| 2 | `components/ui/MapaEsmaecido.tsx` | Se usar `backdrop-filter`, trocar por camada branca 70% | P2 |

## 5. Regras para todo mundo
1. Nenhum número, regra ou texto da demo muda. Só forma.
2. Só uma cor além dos 4 status: `#0b57d0`, e só em ação, foco e rota.
3. Sem sombra (exceto painel flutuante e modal), raio máximo 8px, pílula só em controle interativo.
4. Ícone só quando é botão sem texto (fechar, voltar, atualizar). Nada de ícone ao lado de rótulo.
5. Pesos 400/500/600; nada abaixo de 12px; MAIÚSCULAS só em sigla.
6. Antes do push: print em 1366 e 390 da sua tela.
