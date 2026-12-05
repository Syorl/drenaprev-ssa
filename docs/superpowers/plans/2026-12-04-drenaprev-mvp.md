# DrenaPrev SSA MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar até 01h um app que mostra, para a chuva prevista, quais bocas de lobo da Calçada limpar primeiro e quais ficam descobertas, com envio de foto pelo cidadão.

**Architecture:** Um app Next.js (App Router) na Vercel. Regras puras em `lib/` (nota, rota, geo, carga da demo) com testes. Persistência no Neon via `lib/db.ts`. Páginas em `app/`, componentes em `components/`.

**Tech Stack:** Next.js 15, TypeScript, `@neondatabase/serverless`, Leaflet + react-leaflet, Vitest, `qrcode`.

**Spec:** `docs/superpowers/specs/2026-12-04-drenaprev-design.md`

## Global Constraints

- Código congela às 03h30 de 2026-12-05; fluxo completo publicado até 01h.
- Textos da interface em português do Brasil. Faixa visível: "Dados simulados — piloto Calçada".
- Nota e regras exatamente como no spec; pesos em `lib/indice.ts` como constantes nomeadas.
- 12 pontos por equipe. Raio de mesmo ponto: 30 m. Raio da rua alagada: 100 m.
- Foto: máx. 1280 px, re-codificada em JPEG no navegador; nunca pública antes de `aprovada`.
- Relato e consulta de protocolo nunca pedem login. Gestor: senha `GESTOR_SENHA`.
- Segredos só em `.env.local` / Vercel; `.env.example` versionado sem valores.
- Cada agente só altera as pastas da sua coluna em "Divisão do trabalho" do spec; `lib/tipos.ts` só o coordenador altera.

## Review Focus

1. Ponto limpo há ≤7 dias com relato **anterior** à limpeza → verde; relato **posterior** → entra na nota. (teste na Task 2)
2. Ponto com grade quebrada e obstrução total sob 40 mm → `reparo`, não `critico`, e não entra na rota de limpeza. (teste na Task 2)
3. Relato `invalidado` pelo gestor não conta na nota. (teste na Task 2)
4. Menos críticos que a capacidade → atenção preenche o resto; zero críticos → descobertos vazio, sem erro. (teste na Task 3)
5. Envio de foto sem GPS: o usuário toca no mapa; sem local nenhum o botão de enviar fica desabilitado. (verificação manual na Task 7)

---

### Task 1: Base do projeto e contrato (Claude)

**Files:** Create: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `.gitignore`, `app/layout.tsx`, `app/page.tsx` (placeholder), `lib/tipos.ts`

**Interfaces — Produces (`lib/tipos.ts`):**

```ts
export type Historico = 'sem' | 'eventual' | 'recorrente' | 'cronico';
export type Condicao = 'areia_entulho' | 'lixo' | 'obstrucao_total' | 'grade_quebrada';
export type NivelAgua = 'baixo' | 'medio' | 'alto';
export type Cor = 'critico' | 'atencao' | 'controlado' | 'reparo';
export interface Ponto { id: number; nome: string; rua: string; lat: number; lng: number;
  historico: Historico; pontoBaixo: boolean; ultimaLimpeza: string; reparoEstrutural: boolean }
export interface RelatoBoca { id: number; pontoId: number; condicao: Condicao; criadoEm: string;
  status: 'valido' | 'invalidado' }
export interface Cenario { chuvaMm24h: number; mareAlta: boolean; agora: string }
export interface Avaliacao { nota: number; cor: Cor; limpoRecente: boolean;
  partes: { chuva: number; historico: number; estado: number; tempoMare: number };
  explicacao: string[] }
export interface PontoAvaliado extends Ponto { avaliacao: Avaliacao; verificar: boolean }
export interface ItemRota { pontoId: number; ordem: number; nota: number }
export interface RotaEquipe { equipe: number; itens: ItemRota[] }
export interface ResultadoRota { capacidade: number; rotas: RotaEquipe[]; descobertos: number[];
  curva: { equipes: number; cobertos: number; descobertos: number }[] }
export interface RespostaPontos { cenario: Cenario; pontos: PontoAvaliado[];
  contadores: { criticos: number; atencao: number; controlados: number; reparo: number } }
```

- [ ] Step 1: `npx create-next-app@latest . --ts --app --eslint --no-tailwind --src-dir=false --import-alias "@/*" --use-npm`; add `vitest`, `@neondatabase/serverless`, `leaflet`, `react-leaflet`, `@types/leaflet`, `qrcode`, `@types/qrcode`.
- [ ] Step 2: write `lib/tipos.ts` exactly as above; `.env.example` with `DATABASE_URL=` and `GESTOR_SENHA=`.
- [ ] Step 3: `npm run build` → succeeds. `npx vitest run` → "No test files found" is acceptable.
- [ ] Step 4: commit "feat: base Next.js e contrato de tipos"; push.

### Task 2: Índice de urgência (Claude)

**Files:** Create `lib/indice.ts`, `tests/indice.test.ts`

**Interfaces:** Produces `avaliarPonto(p: Ponto, relatos: RelatoBoca[], c: Cenario): Avaliacao` (relatos já filtrados para o ponto; função ignora invalidados e anteriores à limpeza).

- [ ] Step 1: tests (`agora = '2026-12-04T22:00:00-03:00'`):
  - `recorrente, 40 dias, sem relato, 40mm, não baixo` → `nota 60, cor 'atencao'`; mesmo ponto + relato lixo posterior → `75, 'critico'`.
  - `cronico, 20 dias, relato areia_entulho, 40mm` → `75 'critico'`; com `0mm` → `cor !== 'critico'`.
  - `eventual, obstrucao_total, 40mm` → `'critico'` (regra de obstrução); com 30mm → regra não se aplica (30 não é >30).
  - limpo há 5 dias, relato anterior à limpeza → `limpoRecente true, cor 'controlado'`; relato posterior → não é limpoRecente.
  - `grade_quebrada` → `cor 'reparo'`; `reparoEstrutural: true` no ponto → `'reparo'`.
  - relato `invalidado` obstrucao_total → estado 0.
  - duas confirmações de areia_entulho → estado 13; cinco de obstrução → estado 25 (teto).
  - maré alta: +5 só se `pontoBaixo`.
- [ ] Step 2: `npx vitest run tests/indice.test.ts` → FAIL (módulo inexistente).
- [ ] Step 3: implement. Estado = pior condição válida posterior à limpeza + 3 por relato válido adicional, teto 25. `explicacao` = uma linha por parte, ex.: "Chuva prevista 40 mm: +35".
- [ ] Step 4: tests PASS. Commit "feat: índice de urgência".

### Task 3: Rota, descobertos, curva de equipes e geo (Claude)

**Files:** Create `lib/rota.ts`, `lib/geo.ts`, `tests/rota.test.ts`

**Interfaces:** Produces `distanciaM(a:{lat:number;lng:number}, b:{lat:number;lng:number}): number` (haversine), `proximos<T extends {lat:number;lng:number}>(alvo, itens:T[], raioM:number): T[]`, `gerarRota(pontos: PontoAvaliado[], equipes: number, base: {lat:number;lng:number}, porEquipe = 12): ResultadoRota`. `curva` cobre equipes 1..max(equipes+2, 3).

- [ ] Step 1: tests: 19 críticos + 5 atenção, 1 equipe → 12 cobertos (todos críticos, maior nota primeiro), 7 descobertos; 2 equipes → 0 descobertos, 24 itens; 3 críticos e 1 equipe → 3 críticos + até 9 atenção; zero críticos → `descobertos []`; `reparo` nunca entra; ordem de visita começa no ponto mais próximo da base; `distanciaM` entre dois pontos a 0,001° de latitude ≈ 111 m (±2).
- [ ] Step 2: FAIL → Step 3: implement (selecionar por nota; ordenar todos os selecionados por vizinho mais próximo a partir da base; fatiar em blocos de `porEquipe`) → Step 4: PASS → commit "feat: rota e descobertos".

### Task 4: Carga da demo como contrato (Claude)

**Files:** Create `lib/demo.ts`, `tests/demo.test.ts`

**Interfaces:** Produces `BASE: {lat:number;lng:number}`, `pontosDemo(agora: string): Ponto[]` (40 pontos, ids 1..40, coordenadas reais de ruas da Calçada), `relatosDemo(agora: string): RelatoBoca[]`.

- [ ] Step 1: tests reproduzem o roteiro do spec: 0 mm → 0 críticos; 40 mm → 18; 1 equipe → 12/6; relato lixo no ponto 17 → nota 60→75 e 7 descobertos; 2 equipes → 19 cobertos; contagem por histórico 8/12/12/8.
- [ ] Step 2: FAIL → Step 3: implement (críticos com limpeza 15–60 dias e relato 1–3 dias atrás) → PASS → commit "feat: carga da demo".

### Task 5: Banco Neon e API (Grok)

**Files:** Create `db/schema.sql`, `db/seed.ts` (`npx tsx db/seed.ts`), `lib/db.ts`, `app/api/pontos/route.ts`, `app/api/rotas/route.ts`, `app/api/relatos/route.ts`, `app/api/relatos/[protocolo]/route.ts`, `app/api/relatos/id/[id]/route.ts` (PATCH), `app/api/fotos/[id]/route.ts`

**Interfaces:** Consumes Tasks 1–4. Produces:
- `GET /api/pontos?chuva=40&mare=0` → `RespostaPontos` (`verificar` = existe relato `rua` válido a ≤100 m nas últimas 48 h).
- `POST /api/rotas` body `{chuva:number; mare:boolean; equipes:number}` → `ResultadoRota`.
- `POST /api/relatos` multipart `tipo, lat, lng, ponto_id?, condicao?, nivel_agua?, foto(File)` → `{protocolo:string; pontoSugerido?: number}`; protocolo `DP-` + 6 caracteres; cookie `dp_disp` limita 1 confirmação por ponto por dia (409 com mensagem).
- `GET /api/relatos?perto=lat,lng` → ponto a ≤30 m para sugerir.
- `GET /api/relatos/[protocolo]` → `{protocolo, tipo, status, criadoEm, fotoAprovada}`.
- `PATCH /api/relatos/id/[id]` (gestor) `{status?, aprovarFoto?}`.
- `GET /api/fotos/[id]` → bytes; 404 se não aprovada e sem cookie de gestor.
- `lib/db.ts`: `sql` (neon), `listarPontos(): Promise<Ponto[]>`, `listarRelatosBoca(): Promise<RelatoBoca[]>`, `listarRelatosRua(desde: string)`.

- [ ] Step 1: schema conforme spec + `foto.dados bytea`, `relato.dispositivo text`; seed apaga e recarrega a partir de `lib/demo.ts`.
- [ ] Step 2: `npx tsx db/seed.ts` → "40 pontos".
- [ ] Step 3: rotas; `curl localhost:3000/api/pontos?chuva=40` → `contadores.criticos == 18`; `curl -X POST .../api/rotas -d '{"chuva":40,"mare":false,"equipes":1}'` → `descobertos.length == 6`.
- [ ] Step 4: POST de relato com foto de teste → protocolo; GET do protocolo → status. Commit e push na branch da worktree.

### Task 6: Painel do gestor (Antigravity)

**Files:** Create `app/page.tsx`, `components/Mapa.tsx` (dynamic, `ssr:false`), `components/Simulador.tsx`, `components/PainelPonto.tsx`, `components/Contadores.tsx`, `app/globals.css`

**Interfaces:** Consumes `GET /api/pontos`, `POST /api/rotas`, `GET /api/previsao` (`{mm:number; geradaEm:string; fonte:string}`), types de `lib/tipos.ts`. Enquanto a API não existir, usar `pontosDemo`/`avaliarPonto`/`gerarRota` diretamente num `lib/mock.ts` próprio, trocado depois.

- [ ] Step 1: mapa centrado na Calçada (zoom 16), marcadores circulares: crítico vermelho, atenção laranja, controlado verde, reparo roxo com ícone; descobertos com anel pulsante; marcador "verificar" com ícone de gota.
- [ ] Step 2: contadores no topo (críticos, cobertos, descobertos) grandes, legíveis em projetor.
- [ ] Step 3: simulador: slider 0–80 mm, botão "Usar previsão de hoje (X mm, hh:mm)", maré alta, equipes 1–3 e bloco "+1 equipe → cobre +N críticos" a partir de `curva`.
- [ ] Step 4: painel do ponto: nota, cor, `explicacao`, histórico, última limpeza, fotos aprovadas.
- [ ] Step 5: linha da rota por equipe (polyline numerada). Verificar no navegador: 40 mm + 1 equipe → contadores 18 / 12 / 6. Commit e push.

### Task 7: Telas do cidadão e QR (Antigravity)

**Files:** Create `app/relatar/page.tsx`, `app/protocolo/[codigo]/page.tsx`, `app/qr/page.tsx`, `components/CapturaFoto.tsx`

**Interfaces:** Consumes `POST /api/relatos`, `GET /api/relatos?perto=`, `GET /api/relatos/[protocolo]`.

- [ ] Step 1: fluxo em 4 passos no celular: tipo (boca de lobo / rua alagada) → foto (input `capture="environment"`, redimensiona 1280 px JPEG via canvas) → local (GPS; se negar, toque no mapa; sugestão "É este ponto?" a ≤30 m) → condição ou nível da água → envia → tela com protocolo grande.
- [ ] Step 2: aviso fixo: "Não entre na água nem se arrisque pela foto."
- [ ] Step 3: `/qr` mostra QR de `${origin}/relatar` em tela cheia.
- [ ] Step 4: verificação manual no celular via HTTPS (Review Focus 5). Commit e push.

### Task 8: Previsão, login do gestor, integração e deploy (Claude)

**Files:** Create `app/api/previsao/route.ts`, `app/api/login/route.ts`, `app/login/page.tsx`, `middleware.ts`

- [ ] Step 1: previsão: Open-Meteo `forecast?latitude=-12.93&longitude=-38.50&hourly=precipitation&forecast_days=3&timezone=America/Bahia`; maior soma móvel de 24 h dentro das próximas 48 h; cache 30 min; em falha, `{mm: null}` e o front mantém o slider.
- [ ] Step 2: login: compara com `GESTOR_SENHA`, cookie httpOnly `dp_gestor`; `middleware.ts` protege `PATCH /api/relatos/id/*` e a página de validação.
- [ ] Step 3: merge das worktrees em `master`, `npx vitest run` PASS, `npm run build` PASS.
- [ ] Step 4: deploy na Vercel com `DATABASE_URL` e `GESTOR_SENHA`; rodar o roteiro da demo no link público. Push.

### Se sobrar tempo (nesta ordem)

1. Fechamento do ponto com foto do depois (Antigravity tela + Grok `POST /api/execucoes`).
2. Relatório imprimível `/relatorio` e `GET /api/indicadores`.
3. Slides do pitch e vídeo reserva da demo.
