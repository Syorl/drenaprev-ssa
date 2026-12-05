<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Regras do time DrenaPrev (hackathon)

- Leia `docs/superpowers/specs/2026-12-04-drenaprev-design.md` e a sua task em `docs/superpowers/plans/2026-12-04-drenaprev-mvp.md`.
- Responda e escreva textos de interface em português do Brasil.
- Mexa **só** nas pastas da sua task. `lib/tipos.ts` é o contrato: não altere; peça ao coordenador (Claude) se precisar.
- O registro do npm está bloqueado nesta rede: o `.npmrc` usa `https://registry.yarnpkg.com`. Use `npm i <pkg>` normalmente; se der conflito de peer, `--legacy-peer-deps`.
- Next.js 16: confira `node_modules/next/dist/docs/` antes de usar APIs (ex.: middleware pode ter outro nome).
- Faça commits pequenos na sua branch e `git push -u origin <sua-branch>`. Não faça merge em `master`: o coordenador faz.
- Prazo: fluxo completo até 01h; código congela 03h30.
