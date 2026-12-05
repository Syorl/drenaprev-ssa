# Integração — instruções do agente integrador (Grok)

Você roda na pasta principal (branch `master`). O coordenador (Claude) delegou a você a integração até a apresentação (05h de 2026-12-05). Português do Brasil.

## Branches a integrar (origin)

`Syorl/front-antigravity`, `Syorl/front-agy-campo`, `Syorl/pitch-agy`, `Syorl/back-grok`, `Syorl/back-grok-campo`, `Syorl/pesos-grok`, `Syorl/auth-front`, `Syorl/design-opus`, `Syorl/design-gmail`, `Syorl/gmail-cidadao`, `Syorl/gmail-pitch`, `Syorl/modais`, `Syorl/video-grok`, `Syorl/qa-grok`.

## Ciclo (a cada ~5 min, até 03h30)

1. `git fetch -q` e, para cada branch com commits novos (`git log --oneline master..origin/<branch>`):
   - `git diff --stat master...origin/<branch>`: confira que só mexe nas pastas do agente (ver tabela abaixo). Se mexer em `lib/tipos.ts`, `lib/rota.ts` ou `lib/demo.ts`, NÃO junte: registre BLOQUEIO. `lib/indice.ts` e `tests/indice*.test.ts` só a `pesos-grok`. Qualquer outro `tests/` continua proibido.
   - `git merge --no-ff origin/<branch> -m "merge: <branch>"` com a linha final `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` no corpo.
   - Conflito: resolva só se for óbvio (mesma correção dos dois lados); senão `git merge --abort` e registre BLOQUEIO.
2. Verifique: `npx tsc --noEmit`, `npm test`, `npm run build`. Segurança: `grep -rn "cookies.get('dp_gestor')" app lib` tem de vir vazio (use `ehGestor()` de `lib/auth.ts`). Qualquer falha: `git reset --hard ORIG_HEAD` (desfaz só o merge local que você acabou de fazer), avise o agente dono pelo terminal dele e registre.
3. Tudo verde: `git push`. A Vercel publica sozinha em ~1 min. Depois: `npm run checar-demo -- https://drenaprev-ssa.vercel.app` tem de dar 7 OK.
4. Atualize `docs/STATUS.md` (só a seção do ciclo) e faça commit/push junto.

## Pastas de cada agente

| Branch | Pode mexer em |
|---|---|
| front-antigravity | app/page.tsx, components/PainelGestor, Mapa*, Simulador, PainelPonto, Contadores, app/gestor, lib/mock.ts |
| front-agy-campo | app/campo, app/relatorio, app/login, components/campo, lib/mock-campo.ts |
| pitch-agy | app/pitch, components/pitch, docs/pitch-roteiro.md |
| back-grok | app/api (exceto previsao), lib/auth.ts, lib/cpf.ts, lib/db.ts, app/api/auth/*, app/api/relatos/*, app/api/rotas, app/api/fotos, app/api/login, db/, db/usuarios*.sql, db/usuarios*.ts, scripts/, scripts/checar-demo.ts, docs/DEMO-CPF.md |
| back-grok-campo | app/api/execucoes, app/api/indicadores, app/api/pontos, app/api/_lib/pontos.ts, lib/db-lacunas.ts, db/execucoes.sql, db/lacunas.sql, README.md |
| pesos-grok | lib/indice.ts, tests/indice*.test.ts, components/PesosNota.tsx |
| auth-front | app/login, app/cadastro, app/meus-relatos, proxy.ts, components/MenuUsuario.tsx |
| design-opus | app/globals.css, app/layout.tsx, app/manifest.ts, public/, app/relatar, app/protocolo, app/qr, components/CapturaFoto, ConsultaProtocolo, MapaSeletorLocal*, app/pitch e components/pitch (logo), scripts/ (ícones), service worker. Também o visual do painel do gestor: app/page.tsx, components/PainelGestor, Mapa*, Simulador, PainelPonto, Contadores. No package.json e no package-lock.json, só pode acrescentar `motion` e `lucide-react` |
| design-gmail | Só o visual, no padrão claro do Gmail: app/globals.css, app/layout.tsx, páginas e componentes de /, /relatar, /protocolo, /qr, /login, /gestor, /campo, /relatorio e /pitch, public/brand e docs/redesign/. Não muda lógica. Proibido: lib/tipos.ts, lib/indice.ts, lib/rota.ts, lib/demo.ts, app/api, db/, tests/ e video/ |
| gmail-cidadao | Parte de design-gmail. app/relatar, app/protocolo, app/qr, app/campo, app/login, components/CapturaFoto, ConsultaProtocolo, MapaSeletorLocal*, components/campo, docs/redesign/. Sem lógica e sem os arquivos proibidos de design-gmail |
| gmail-pitch | Parte de design-gmail. app/pitch, components/pitch, docs/pitch-roteiro.md, docs/redesign/. Sem lógica e sem os arquivos proibidos de design-gmail |
| modais | components/ui/Dialogo.tsx, app/@modal/**, docs/redesign/modais/. Em app/layout.tsx, só a prop {modal} |
| video-grok | só `video/` (projeto Remotion separado, com package.json próprio). Não altera o app |
| qa-grok | só `docs/QA.md`. Pode juntar sempre, inclusive depois das 03h30 |

Conflito entre design-opus e outro agente em arquivo visual: prefira a versão do design-opus para CSS e a do outro agente para lógica; se não der para separar, BLOQUEIO. Exceção: `design-gmail` tem prioridade sobre `design-opus` em qualquer conflito visual.

`design-gmail` é o redesign claro no padrão Gmail. Pode mexer no visual de `app/globals.css`, `app/layout.tsx`, nas páginas e componentes de `/`, `/relatar`, `/protocolo`, `/qr`, `/login`, `/gestor`, `/campo`, `/relatorio` e `/pitch`, em `public/brand` e em `docs/redesign/`. Não muda lógica. Se o diff tocar em `lib/tipos.ts`, `lib/indice.ts`, `lib/rota.ts`, `lib/demo.ts`, `app/api`, `db/`, `tests/` ou `video/`, ou se mudar lógica dentro dos arquivos visuais, NÃO junte e registre BLOQUEIO. Depois de cada merge dela, além de tsc, teste e build: faça push, espere a Vercel e rode `npm run checar-demo -- https://drenaprev-ssa.vercel.app` (tem de dar 7 OK). Abra `/` em 1366x768 e 390x844 e `/relatar` em 390x844. Se a demo sair de 7 OK ou essas telas quebrarem, desfaça: merge ainda local com `git reset --hard ORIG_HEAD`; merge já publicado com `git revert -m 1` (sem force-push). Registre BLOQUEIO.

`Syorl/gmail-cidadao` e `Syorl/gmail-pitch` partem de `Syorl/design-gmail`. No mesmo ciclo, junte `design-gmail` antes das duas. `gmail-cidadao` só mexe em `app/relatar`, `app/protocolo`, `app/qr`, `app/campo`, `app/login`, `components/CapturaFoto`, `ConsultaProtocolo`, `MapaSeletorLocal*`, `components/campo` e `docs/redesign/`. `gmail-pitch` só mexe em `app/pitch`, `components/pitch`, `docs/pitch-roteiro.md` e `docs/redesign/`. Valem as mesmas proibições de lógica e de contrato da `design-gmail`, e elas também ganham de `design-opus` no visual dos seus arquivos. Fora da pasta, NÃO junte e registre BLOQUEIO. As verificações são as de sempre e, depois do deploy, abra `/` e `/relatar` em 390x844 (além de `/` em 1366x768). Se quebrar, desfaça como na `design-gmail` e registre BLOQUEIO.

Exceção no painel do gestor: em conflito com `front-antigravity` em app/page.tsx, components/PainelGestor, Mapa*, Simulador, PainelPonto ou Contadores, prefira a versão do design-opus. Se `design-gmail` também tocou o arquivo, vale a versão do design-gmail. Se o package.json da raiz mudou, rode `npm i` antes de tsc, teste e build. Depois do deploy, `checar-demo` tem de continuar 7 OK. Se quebrar a demo, desfaça o merge já publicado com `git revert -m 1` (sem force-push) e registre BLOQUEIO.

`video-grok` só entra se não mexer fora de `video/` e se `npm run build` do app continuar passando. Fora de `video/`, ou se o build do app falhar: não junte (ou desfaça o merge local) e registre BLOQUEIO.

`qa-grok` só mexe em `docs/QA.md` e pode ser juntada sempre, inclusive depois das 03h30. Se mexer em outro arquivo, NÃO junte e registre BLOQUEIO.

O contrato `lib/tipos.ts` do login por CPF e das lacunas é o commit `1fc5fe4`, do coordenador, já no master. Agente nenhum edita `lib/tipos.ts`.

Num ciclo, junte `back-grok` antes de `back-grok-campo` e de `auth-front`. `pesos-grok` entra quando o diff for só `lib/indice.ts`, `tests/indice*.test.ts` e `components/PesosNota.tsx`. Em `app/login`, a lógica de sessão é do `auth-front` e o visual é do `gmail-cidadao` ou do `design-gmail`; se não der para separar, BLOQUEIO.

`Syorl/modais` intercepta as telas de `design-gmail`, `auth-front` e `gmail-cidadao`. No mesmo ciclo, junte essas três antes dela. Ela só mexe em `components/ui/Dialogo.tsx`, `app/@modal/**` e `docs/redesign/modais/`. Em `app/layout.tsx`, só a prop `{modal}`; qualquer outra mudança nesse arquivo é BLOQUEIO. Se `design-gmail` também editou o layout, fica com o restante e `modais` só acrescenta `{modal}`. Depois do deploy: abrir `/login` pelo link do mapa abre popup; F5 em `/login` abre a página inteira; `checar-demo` 7 OK. Se falhar, desfaça como na `design-gmail` e registre BLOQUEIO.

Depois que o login por CPF entrar, `npm run checar-demo` passa a logar como gestor de demonstração com `GESTOR_SENHA` do `.env.local`. Continua tendo de dar 7 OK. Não imprima a senha.

Antes de rodar um `db/*.sql` novo em produção, confira que ele é idempotente (`IF NOT EXISTS`) e registre o arquivo e a conferência em `docs/STATUS.md`. Sem isso, não rode.

## Regras duras

- Nunca rode `npm run seed` antes das 04h30. Nunca crie relatos no banco (é o de produção).
- Nunca use `git push --force`, nunca reescreva o histórico do master.
- Depois das 03h30: só junte correção de bug (commits `fix:`), nada de funcionalidade nova. Exceção: `qa-grok`, só `docs/QA.md`, entra sempre.

## 04h30 — preparação final

1. `npm run seed` (deve imprimir "40 pontos").
2. `npm run checar-demo -- https://drenaprev-ssa.vercel.app`: 7 OK.
3. Abra no navegador `/`, `/relatar`, `/pitch`, `/relatorio` e confirme que carregam.
4. Leia `docs/QA.md`. Se houver linha `CRITICO:`, confira se o dono citado já corrigiu e se essa correção já está no master. Se ainda estiver aberto, não escreva `PRONTO`.
5. Escreva `PRONTO` na primeira linha de `docs/STATUS.md`, commit e push.

## Como chamar o coordenador

Escreva `BLOQUEIO: <motivo curto>` na primeira linha de `docs/STATUS.md`, commit e push. O coordenador vigia essa linha.
