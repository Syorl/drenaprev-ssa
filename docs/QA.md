# QA — DrenaPrev SSA

Produção: https://drenaprev-ssa.vercel.app
Agente: qa-grok. Sem escrever código do app. Sem enviar relato, sem fechar ponto, sem aprovar foto.

Resolvido em 00h35: /qr em 1366x768 e 1280x720 mostra o QR, a URL e o aviso "Não entre na água nem se arrisque pela foto." inteiros, sem rolagem. Dono: design-opus. Correção fce63a3 já estava no master e em produção.

## Ciclo 23:50 (2026-12-04)

Roteiro do mapa (`/`), conferido no desktop 1366x768 e no celular 390x844. Nenhum relato foi enviado.

- 0 mm: 0 críticos e 0 marcadores vermelhos.
- 40 mm e 1 equipe: 18 críticos, 12 cobertos, 6 descobertos.
- 40 mm e 2 equipes: 18 cobertos, 0 descobertos.
- Ponto 17 em 40 mm: atenção, nota 60, explicação +35 chuva, +20 histórico, +0 estado, +5 tempo (40 dias).
- `/relatorio` no cenário padrão 40 mm e 1 equipe: 18 / 12 / 6.
- Slides 1 a 7 de `/pitch` em 1366x768: números do roteiro corretos e o QR do slide 3 visível (também em 1280x720).
- Console sem erro nas telas visitadas. Sem rolagem horizontal da página.

| Hora | Tela | Viewport | Bug | Dono | Status |
| --- | --- | --- | --- | --- | --- |
| 23:50 | /qr | 1366x768 e 1280x720 | QR termina em y=757. Em 768px a URL (y=771) e o aviso de não entrar na água (y=887) ficam fora da tela. Em 720p o próprio QR passa da dobra. A página de projeção rola. | design-opus | resolvido em 00h35 |
| 23:50 | / | 390x844 | A pílula "Reparo 0" vai até x=402 e corta o número. Atalhos 0/20/40/60 mm têm 36px de altura, as linhas da curva 35px e o zoom do mapa 30px. | design-opus | avisado |
| 23:50 | /pitch slide 3 | 390x844 | O QR começa em y=848 e a página não rola (scrollHeight=844), então o código não aparece. Anterior, Próximo, Tela cheia e Banca têm 32px de altura. No projetor o QR aparece. | pitch-agy | avisado |
| 23:50 | /campo e /campo/17 | 390x844 | Relatório e Mapa têm 31px. Em /campo/17, Login gestor, Pontos e Mapa têm 34px. | front-agy-campo | avisado |
| 23:50 | /relatorio | 390x844 | Botões de chuva, de equipes e Previsão têm 40px. Mapa do gestor, Tela de campo e Imprimir têm 42px. | front-agy-campo | avisado |

## Conferência 00h35 (produção)

`/qr` em https://drenaprev-ssa.vercel.app/qr. Nos dois viewports o QR, a URL `drenaprev-ssa.vercel.app/relatar` e o aviso "Não entre na água nem se arrisque pela foto." ficam inteiros na tela, e a página não rola.

- 1366x768: QR y=174–594 (420 px), URL y=608–652, aviso y=568–616. scrollHeight=768.
- 1280x720: QR y=150–570 (420 px), URL y=584–628, aviso y=542–590. scrollHeight=720.

## O que passou neste ciclo

- `/relatar` no passo 1 (tipo) e no passo 2 (foto), nos dois viewports. Parei antes de escolher arquivo e antes de enviar.
- `/protocolo/DP-XXXX`: "Protocolo não encontrado", sem erro de console.
- `/login` abre. `/gestor/relatos` manda para `/login?next=/gestor/relatos`. Não entrei com senha.
- `/campo` lista os pontos. `/campo/17` abre o fechamento com nota 60 e a explicação. Não fechei o ponto.
- `/pitch` slides 1 a 7 no desktop, sem corte em 1366x768. Slide 3 também cabe em 1280x720.

## Observações (não avisei)

- A contagem de críticos anima (passa por 17 antes de assentar em 18). O valor final está certo. Não tratar o número intermediário como bug.
- Atribuição "Leaflet | © OpenStreetMap" fica em inglês, como a licença do mapa exige.
- Ponto 15 aparece como "Via sem nome (Calçada)". Não entra no roteiro falado.
