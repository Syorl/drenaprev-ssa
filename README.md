# DrenaPrev SSA

Mapa que mostra, antes da chuva, quais bocas de lobo da Calçada limpar primeiro e quais ficarão descobertas.

**Pitch:** a chuva tem previsão, então a limpeza pode ter prioridade.

Piloto simulado para o hackathon em Salvador. Não substitui a rotina da Seman: ordena o que a equipe consegue fazer com a previsão do dia.

Produção: [https://drenaprev-ssa.vercel.app](https://drenaprev-ssa.vercel.app)

## O problema

A limpeza de boca de lobo costuma seguir a rua, sem saber onde a próxima chuva vai pesar mais. Com poucas equipes, parte dos pontos críticos fica de fora. O DrenaPrev calcula a urgência de cada ponto, monta a rota que cabe no dia e deixa explícito o que continua descoberto.

## Como funciona a nota

A nota soma quatro partes. Relato invalidado pelo gestor não entra. Relato anterior à última limpeza também não entra. O estado atual é a pior condição entre os relatos válidos de boca posteriores à limpeza.

| Parte | Peso |
|---|---|
| Chuva em 24 h | 0 mm = 0; até 10 mm = 10; até 30 mm = 20; acima de 30 mm = 35 |
| Histórico | sem registro = 0; eventual = 10; recorrente = 20; crônico = 30 |
| Estado atual | areia ou entulho = 10; lixo = 15; obstrução total = 25. Cada confirmação extra soma 3, com teto 25 |
| Tempo e maré | +5 se faz mais de 30 dias sem limpeza; +5 se a maré está alta e o ponto é baixo |

A cor segue esta ordem:

1. Reparo estrutural, ou relato válido de grade quebrada: **reparo**. Não entra na rota de limpeza.
2. Limpo há 7 dias ou menos, sem relato posterior: **controlado**.
3. Obstrução total com mais de 30 mm previstos: **crítico**.
4. Nos demais, nota 75 ou mais = crítico, de 45 a 74 = atenção, abaixo de 45 = controlado.

## Rota e descobertos

Cada equipe visita até 12 pontos. Entram primeiro os críticos, da maior nota para a menor. Se ainda houver vaga, entram os de atenção. A ordem de visita é o vizinho mais próximo, a partir da base da equipe na Calçada.

Crítico que não cabe nessa capacidade é **descoberto**: continua no mapa, fora da rota. O painel mostra o efeito de mais uma equipe, isto é, quantos críticos a equipe extra passaria a cobrir.

Um relato de rua alagada válido marca, por 48 horas, as bocas de lobo a até 100 m para verificação.

## Telas

| Tela | Endereço |
|---|---|
| Mapa do gestor, simulador e rotas | [https://drenaprev-ssa.vercel.app/](https://drenaprev-ssa.vercel.app/) |
| Cidadão envia foto | [https://drenaprev-ssa.vercel.app/relatar](https://drenaprev-ssa.vercel.app/relatar) |
| Consulta do protocolo | [https://drenaprev-ssa.vercel.app/protocolo/DP-000001](https://drenaprev-ssa.vercel.app/protocolo/DP-000001) |
| QR code para projetar | [https://drenaprev-ssa.vercel.app/qr](https://drenaprev-ssa.vercel.app/qr) |
| Login do gestor | [https://drenaprev-ssa.vercel.app/login](https://drenaprev-ssa.vercel.app/login) |
| Triagem dos relatos | [https://drenaprev-ssa.vercel.app/gestor/relatos](https://drenaprev-ssa.vercel.app/gestor/relatos) |
| Lista da equipe de campo | [https://drenaprev-ssa.vercel.app/campo](https://drenaprev-ssa.vercel.app/campo) |
| Fechamento do ponto com foto do depois | [https://drenaprev-ssa.vercel.app/campo/1](https://drenaprev-ssa.vercel.app/campo/1) |
| Relatório imprimível | [https://drenaprev-ssa.vercel.app/relatorio](https://drenaprev-ssa.vercel.app/relatorio) |
| Pitch | [https://drenaprev-ssa.vercel.app/pitch](https://drenaprev-ssa.vercel.app/pitch) |

O cidadão não precisa de login. O gestor usa a senha de `GESTOR_SENHA`. A equipe fecha o ponto se estiver a até 50 m. Mais longe, só o gestor autenticado, com justificativa.

## Stack

- Next.js 16 (App Router) e TypeScript
- Neon Postgres, via `@neondatabase/serverless`
- Leaflet e OpenStreetMap
- Previsão de chuva na Open-Meteo, sem chave
- Deploy na Vercel

## Como rodar local

```bash
npm i
```

Crie `.env.local` na raiz, sem commitar:

```bash
DATABASE_URL=postgres://...
GESTOR_SENHA=...
```

```bash
npm run seed
npm run dev
npm test
npm run checar-demo
```

`npm run dev` abre [http://localhost:3000](http://localhost:3000). `npm test` confere a nota, a rota e o roteiro da demo. `npm run checar-demo` confere os mesmos números na API local. `npm run seed` apaga e recarrega a carga fictícia: use só no banco de desenvolvimento.

## Números da demo

A carga tem 40 pontos: 8 crônicos, 12 recorrentes, 12 eventuais e 8 sem registro. Oito crônicos têm relato de areia ou entulho. Dez recorrentes têm obstrução total. Os outros 22 não têm relato. O ponto 17 é recorrente, não está em área baixa, está há 40 dias sem limpeza e não tem relato.

Com essa carga:

- 0 mm: nenhum ponto vermelho.
- 40 mm: 18 críticos.
- 1 equipe: 12 cobertos e 6 descobertos.
- Foto de lixo no ponto 17: a nota dele vai de 60 para 75 e, com 1 equipe, os descobertos passam a 7.
- 2 equipes, já com o ponto 17 crítico: 19 críticos cobertos.

## Dados simulados

Os 40 pontos são fictícios. Nomes, histórico, limpezas e relatos de boca da carga foram criados para o piloto e aparecem na tela como "Dados simulados — piloto Calçada". As ruas e as coordenadas são aproximadas, só para o mapa. A previsão de chuva é a da Open-Meteo para a região. Foto enviada pelo cidadão ou pela equipe durante o uso do piloto fica no banco, mas não representa um cadastro oficial de drenagem.
