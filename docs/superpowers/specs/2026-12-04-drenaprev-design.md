# DrenaPrev SSA — design do MVP do hackathon

Data: 2026-12-04 · Base: "DrenaPrev SSA especificação do MVP.docx" (J Gandolfi)

## Intenção

Mapa que mostra, antes da chuva, quais bocas de lobo da Calçada limpar primeiro e
**quais ficarão descobertas**. Piloto simulado, dados fictícios identificados na tela.
Pitch: "a chuva tem previsão, então a limpeza pode ter prioridade."

O diferencial frente a outras equipes: mostrar o que fica de fora e quanto cada
equipe a mais resolve, com a previsão real do dia.

## Prazo e equipe

- Hoje 21h50. Código congela 03h30. Apresentação às 05h.
- Um humano (Guilherme) + agentes: Claude (coordenação), Grok CLI, Antigravity.
- Fluxo completo publicado até 01h, mesmo simples.

## Objetivos

1. Mapa com 40 pontos coloridos (vermelho, laranja, verde, reparo estrutural) e contadores.
2. Simulador: chuva 0–80 mm/24h, maré alta, nº de equipes (1–3).
3. **Previsão real de hoje** (Open-Meteo, sem chave) como valor inicial do simulador, com hora da previsão.
4. Nota 0–100 com explicação no painel do ponto (regras da spec, intactas).
5. Rota por equipe + lista de **descobertos**, destacados no mapa.
6. **"+1 equipe"**: mostra quantos críticos cada equipe a mais cobre.
7. Cidadão sem login: foto de boca de lobo ou rua alagada, via QR code, recebe protocolo.
8. Rua alagada marca bocas de lobo a até 100 m "para verificação".
9. Gestor valida/invalida relatos (senha única).

## Fora do escopo (só se sobrar tempo, nesta ordem)

1. Fechamento do ponto com foto do depois (fica verde).
2. Relatório imprimível e GET /indicadores completo.
3. Perfil de equipe de campo com login.

Não entra: notificações, offline, CSV, maré real, triagem automática.

## Anti-objetivos

- A demo ao vivo falhar (números diferentes do roteiro). Os números da seção
  "Demo" são contrato e têm teste automático.
- Parecer substituir a Seman: o texto da tela fala em "ordenar a rotina".
- Expor foto não aprovada ao público.

## Abordagens consideradas

- **A (escolhida): um app Next.js na Vercel + Neon.** Um link HTTPS só (QR code),
  fotos no próprio Neon, cada agente com sua pasta.
- B: front e API separados — dois deploys, CORS, mais pontos de falha de madrugada.
- C: quase tudo no navegador — rápido, mas com cara de protótipo.

## Stack (decisões do coordenador)

- Next.js (App Router, TypeScript), deploy na Vercel.
- Neon Postgres via `@neondatabase/serverless`. `DATABASE_URL` em `.env.local` / Vercel.
- Leaflet + react-leaflet, tiles OpenStreetMap (carregar só no cliente).
- Fotos: o navegador redimensiona para no máx. 1280 px e re-codifica em JPEG via
  canvas (isso remove EXIF/GPS da foto). Gravadas como `bytea` na tabela `foto`,
  servidas por `GET /api/fotos/[id]`.
- Gestor: senha em `GESTOR_SENHA`, cookie httpOnly. Sem cadastro de usuários.
- Testes: Vitest, só para `lib/indice.ts` e `lib/rota.ts` e o cenário da demo.

## Dados (Neon)

Tabelas da spec, com ajustes:

- `ponto(id, nome, rua, lat, lng, historico['sem','eventual','recorrente','cronico'], ponto_baixo, ultima_limpeza, reparo_estrutural)`
- `relato(id, protocolo, tipo['boca','rua'], ponto_id null, lat, lng, condicao null, nivel_agua null, status['valido','invalidado'], dispositivo, criado_em)`
  - condicao: `areia_entulho | lixo | obstrucao_total | grade_quebrada`
  - nivel_agua: `baixo | medio | alto`
- `foto(id, relato_id, rota_item_id null, mime, dados bytea, momento['antes','depois'], aprovada)`
- `cenario`, `rota`, `rota_item` como na spec (rota pode ser calculada sem gravar no MVP).

## Regras (iguais à spec)

Nota = chuva (0/10/20/35) + histórico (0/10/20/30) + estado atual (0/10/15/25, +3 por
confirmação extra, teto 25) + tempo/maré (+5 se >30 dias sem limpeza, +5 se maré alta e ponto baixo).

Ordem: grade quebrada → reparo estrutural; limpo ≤7 dias sem relato posterior → verde;
obstrução total com >30 mm → crítico; senão ≥75 crítico, 45–74 atenção, <45 controlado.

Estado atual = pior condição entre relatos válidos posteriores à última limpeza.

Rota: capacidade = equipes × 12; críticos por nota decrescente, depois atenção;
ordem de visita por vizinho mais próximo a partir da base. Críticos que não cabem = descobertos.

Relato de boca a ≤30 m de um ponto é sugerido como esse ponto; usuário confirma.
Um dispositivo (cookie) confirma um ponto uma vez por dia.

## Demo (contrato, coberto por teste)

Carga: 40 pontos (8 crônicos, 12 recorrentes, 12 eventuais, 8 sem registro), 2 equipes,
limpezas entre 3 e 60 dias atrás.

- 8 crônicos com relato de areia/entulho; 10 recorrentes com obstrução total; 22 sem relato.
- Ponto 17: recorrente, fora de área baixa, 40 dias sem limpeza, sem relato.
- Pontos críticos limpos há mais de 7 dias, com relato posterior à limpeza.

Resultados esperados:

- 0 mm → nenhum vermelho. 40 mm → 18 vermelhos.
- 1 equipe → 12 cobertos, 6 descobertos.
- Foto de lixo no Ponto 17 → nota 60 → 75, descobertos 7.
- 2 equipes → 19 críticos cobertos.

## API

| Rota | Função |
|---|---|
| GET /api/pontos?chuva=40&mare=0 | pontos com nota, cor, explicação |
| GET /api/previsao | maior chuva 24h nas próximas 48h na Calçada (Open-Meteo) + hora |
| POST /api/relatos | multipart: tipo, lat, lng, ponto_id?, condicao/nivel_agua, foto → protocolo |
| GET /api/relatos/[protocolo] | situação do relato |
| PATCH /api/relatos/[id] | gestor valida/invalida, aprova foto |
| POST /api/rotas | {chuva, mare, equipes} → rotas por equipe + descobertos + curva "+1 equipe" |
| GET /api/fotos/[id] | imagem (só aprovada, ou gestor logado) |
| POST /api/login | senha do gestor |

## Telas

- `/` gestor: mapa em tela cheia, contadores no topo (críticos, cobertos, descobertos),
  painel lateral com simulador e "+1 equipe", painel do ponto ao clicar, faixa
  "Dados simulados — piloto Calçada".
- `/relatar` celular: escolher tipo → foto → local (GPS ou toque no mapa) → condição → protocolo.
  Aviso: não entre na água nem se arrisque pela foto.
- `/protocolo/[codigo]` situação.
- `/qr` QR code do link de `/relatar` para projetar.

## Divisão do trabalho

Contrato comum: `lib/tipos.ts` (escrito pelo coordenador antes de todos).

| Agente | Pastas | Entrega |
|---|---|---|
| Claude | `lib/tipos.ts`, `lib/indice.ts`, `lib/rota.ts`, `tests/` | regras + testes da demo, integração, deploy |
| Grok | `db/`, `lib/db.ts`, `app/api/` | schema, carga da demo, rotas da API |
| Antigravity | `app/` (páginas), `components/` | mapa, painel, simulador, telas de celular, QR |

Cada agente em sua worktree do Orca; o coordenador faz o merge em `master`.

## Deixado ao builder

Coordenadas exatas dos 40 pontos (ruas reais da Calçada, conferidas no mapa), base da
equipe, visual (paleta acessível, legível em projetor), textos da interface.
