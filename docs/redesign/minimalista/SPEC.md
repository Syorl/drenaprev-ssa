# DrenaPrev SSA — redesign minimalista

Diretor de design: Claude (Opus). Base: produção em https://drenaprev-ssa.vercel.app, 05/12 madrugada.
Prints de antes em `antes/`, mocks em `direcao-N.html` e `direcao-N-{1366,390}.png`.
Skills usadas: anti-slop (visual-taste e vectorlab), frontend-design, spacing, typography.

**Intocável:** números, regras de negócio, textos da demo e as 4 cores de status
(crítico `#d93025`, atenção `#e37400` / texto `#8a4b00`, controlado `#188038`, reparo `#9334e6`).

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
