# DrenaPrev SSA — Roteiro do Pitch (3 minutos)

- **URL de produção:** `https://drenaprev-ssa.vercel.app`
- **Rota da apresentação:** `https://drenaprev-ssa.vercel.app/pitch`
- **Atalhos no teclado:**
  - `→` / `Espaço` / `PageDown`: próximo slide (ou deslizar para a esquerda no toque)
  - `←` / `PageUp`: slide anterior (ou deslizar para a direita no toque)
  - `1` a `8`: ir direto para um slide
  - `F`: alternar tela cheia
  - `T`: exibir/pausar cronômetro regressivo discreto de 3 minutos (duplo clique zera)
  - `Q`: abrir/fechar o **slide extra escondido** com respostas às perguntas duras da banca (`Esc` também volta)
- **Regra de ouro:** falar com transparência que os 40 pontos na Calçada são dados simulados (faixa amarela sempre visível) e que a previsão de chuva é real (Open-Meteo). Não fazer nenhuma afirmação fora do escopo do piloto.

---

## Checklist — 10 minutos antes de subir ao palco

1. **Conferir o link e o projetor em tela cheia (`F`):** abrir `https://drenaprev-ssa.vercel.app/pitch` no navegador do notebook da apresentação, colocar em tela cheia (`F`) e passar pelos 8 slides para confirmar que nada corta na resolução do projetor (testado em 1280×720, 1366×768 e 1920×1080).
2. **Testar o QR Code do Slide 3 a 3 metros:** apontar a câmera de um celular a ~3 m da tela/projetor no Slide 3 e verificar se abre `https://drenaprev-ssa.vercel.app/relatar`. Da cadeira, a frase «Entre com o CPF de demonstração» e o rótulo «Entrar como jurado (demonstração)» precisam ser legíveis. O número do CPF fica só em `docs/DEMO-CPF.md` — não digitar nem projetar.
3. **Deixar o mapa (`/`) pré-aberto e com o estado limpo da demo:** abrir `/` em uma segunda aba, conferir se `0 mm` mostra `0` críticos e `40 mm + 1 equipe` mostra `18` críticos, `12` cobertos e `6` descobertos, e verificar se o **Ponto 17** está em atenção (nota `60`, sem relato prévio).
4. **Fazer login do gestor com antecedência (se for mostrar `/campo` ou validação):** autenticar em `/login` com `GESTOR_SENHA` na mesma janela do navegador — necessário para aprovar relatos em `/gestor/relatos` e obrigatório para fechar ponto em `/campo` estando longe da Calçada (>50 m do ponto, exigindo também justificativa).
5. **Combinar a participação do jurado e silenciar notificações:** ativar modo *Não Perturbe* no notebook, manter a aba `/pitch` no Slide 1 com o timer pronto (`T`), e alinhar a instrução exata para o jurado no Slide 3: tocar em **Entrar como jurado (demonstração)** e, em seguida, no **Ponto 17**, escolhendo **Lixo ou folhas**.

---

## Mapa de tempo (total: 03:00)

| Slide | Tema | Janela | Duração |
|---|---|---|---|
| 1 | A rua alaga e a água para na porta do comércio | `0:00 – 0:20` | 20 s |
| 2 | A prefeitura já limpa — por onde começar e o que fica de fora | `0:20 – 0:40` | 20 s |
| 3 | Transição + **Demo ao vivo** (QR `/relatar` + mapa `/`) | `0:40 – 1:40` | 60 s |
| 4 | Como a nota funciona (35 / 30 / 25 / 10 + regras) | `1:40 – 2:00` | 20 s |
| 5 | O diferencial: descobertos e "+1 equipe" | `2:00 – 2:15` | 15 s |
| 6 | Piloto na Calçada, sem sensores, 3 indicadores | `2:15 – 2:35` | 20 s |
| 7 | Como avaliamos a usabilidade (10 heurísticas de Nielsen) | `2:35 – 2:50` | 15 s |
| 8 | Fecho | `2:50 – 3:00` | 10 s |
| Extra (`Q`) | Perguntas duras da banca (só após o pitch) | Sob demanda | — |

---

## Fala slide a slide

### Slide 1 — O problema na rua (`0:00 – 0:20` · 20 s)

**Na tela:** Manchete *"A rua alaga e a água para na porta do comércio."* + bocas de lobo cheias de terra, entulho e lixo na Calçada.

> **Fala:**
> "Quando a chuva aperta na Calçada, a cena se repete: a rua alaga e a água para na porta do comércio. E muitas vezes o problema começa antes da chuva — em bocas de lobo cheias de terra, entulho e lixo. Hoje o alerta quase sempre chega quando a água já tomou a rua."

---

### Slide 2 — A prefeitura já limpa (`0:20 – 0:40` · 20 s)

**Na tela:** Seman, Limpurb e Codesal + as duas perguntas: (1) por onde começar e (2) o que vai ficar descoberto.

> **Fala:**
> "Salvador já tem equipes na rua — Seman na drenagem, Limpurb na limpeza urbana, Codesal na resposta à chuva. O DrenaPrev SSA não vem substituir ninguém. Ele vem responder duas perguntas antes da água subir: com a chuva prevista para as próximas 48 horas, **por onde começar a limpar** — e **quais pontos críticos vão ficar de fora** com as equipes que temos hoje?"

---

### Slide 3 — Demo ao vivo (`0:40 – 1:40` · 60 s)

**Na tela:** QR Code grande apontando para `/relatar`, a frase «Entre com o CPF de demonstração», o rótulo do botão **Entrar como jurado (demonstração)** (sem o número do CPF), link direto para abrir o mapa (`/`) em nova aba e os 4 passos da demo.

> **Fala na transição (`0:40 – 0:50`, 10 s):**
> "Em vez de ficar só no slide, vamos ver funcionando. Aponte a câmera para o QR. Toque em **Entrar como jurado (demonstração)** — o CPF entra sozinho, sem digitar. Fora da Calçada, o app deixa tocar no mapa: **Ponto 17**, qualquer foto e **Lixo ou folhas** — enquanto eu abro o mapa do gestor."
>
> *(Clicar em **Abrir mapa do gestor (/) ↗** — abre em nova aba para manter `/pitch` pronto no `Ctrl+Tab`.)*

> **Roteiro no mapa ao vivo (`0:50 – 1:40`, 50 s):**
> 1. **Abertura (10 s):** "Aqui estão 40 pontos simulados na Calçada — sempre sinalizados na faixa amarela. O simulador já abre com a previsão real de hoje via Open-Meteo. Com 0 mm, nenhum ponto fica vermelho."
> 2. **40 mm + 1 equipe (15 s):** "Quando simulamos 40 mm em 24 horas, sobem **18 pontos críticos**. Com **1 equipe** — capacidade de 12 pontos no turno — o mapa traça a rota dos 12 mais urgentes e deixa **6 descobertos** pulsando em vermelho. O que fica de fora não some."
> 3. **Relato do jurado no Ponto 17 (15 s):** "O jurado tocou em **Entrar como jurado (demonstração)** e seguiu para o **Ponto 17**. Assim que chega o relato de **lixo**, o ponto sai de atenção (nota **60**) para crítico (nota **75**), e os descobertos sobem para **7**."
> 4. **+1 equipe (10 s):** "E aqui está a decisão para o gestor: no bloco **+1 equipe**, passar de 1 para 2 equipes cobre todos os **19 críticos** e zera os descobertos antes da chuva cair."
>
> *(Opcional, só se a banca pedir para ver fechamento em `/campo` durante o Q&A: lembrar que, estando fora do raio de 50 m do ponto, a tela `/campo` exige o **gestor logado** e uma **justificativa** escrita junto com a foto do depois — justamente para impedir fechamento falso à distância.)*
>
> *(Voltar para a aba `/pitch` e apertar `→` para o Slide 4.)*

---

### Slide 4 — Como a nota funciona (`1:40 – 2:00` · 20 s)

**Na tela:** Barra proporcional 35 / 30 / 25 / 10 + 4 regras na ordem exata.

> **Fala:**
> "Não tem caixa-preta. Cada ponto recebe uma nota de 0 a 100 explicada linha a linha: até **35 pontos** para a chuva prevista, **30** para o histórico de alagamento, **25** para o estado atual com relatos válidos e **10** para tempo sem limpeza e maré alta em ponto baixo. E regras operacionais claras: grade quebrada vai para reparo estrutural sem travar a equipe de limpeza; ponto limpo há até 7 dias sem relato novo fica verde; obstrução total com mais de 30 mm já vira crítico."

---

### Slide 5 — O diferencial (`2:00 – 2:15` · 15 s)

**Na tela:** Barras comparando 1 equipe, 2 equipes e 3 equipes (com toggle opcional entre 18 críticos e 19 críticos após o relato no Ponto 17).

> **Fala:**
> "Mapas de reclamação existem vários. O diferencial do DrenaPrev SSA é juntar a previsão real do dia com a capacidade real das equipes. Em vez de entregar só uma lista infinita de chamados, ele mostra **exatamente o que vai ficar descoberto** e **quantos pontos críticos cada equipe a mais resolve** antes da chuva."

---

### Slide 6 — Piloto na Calçada, sem sensores e 3 indicadores (`2:15 – 2:35` · 20 s)

**Na tela:** Zero hardware na rua + os 3 indicadores do piloto.

> **Fala:**
> "E dá para começar amanhã na Calçada **sem instalar um único sensor** na rua — só navegador, previsão pública, rotina da prefeitura e foto do cidadão via QR code, sempre validada pelo gestor antes de virar pública. E o piloto mede três indicadores objetivos: **críticos limpos antes da chuva**, **reincidência** nos pontos atendidos e **tempo até a limpeza**."

---

### Slide 7 — Como avaliamos a usabilidade (`2:35 – 2:50` · 15 s)

**Na tela:** as 10 heurísticas de Nielsen e a nota de 0 a 10 de cada uma, lida de `docs/QA.md`. Sem nota no ciclo, a linha diz "avaliação em andamento".

> **Fala:**
> "A usabilidade tem nota. São as 10 heurísticas de Nielsen, de 0 a 10, no fim de cada ciclo de QA. Este placar é o mais recente. Sem nota ainda, a linha diz: avaliação em andamento."

---

### Slide 8 — Fecho (`2:50 – 3:00` · 10 s)

**Na tela:** *"A chuva tem previsão, então a limpeza pode ter prioridade."*

> **Fala:**
> "DrenaPrev SSA: **a chuva tem previsão, então a limpeza pode ter prioridade.** Obrigado — estamos abertos às perguntas da banca."

---

## Slide Extra Escondido — Perguntas duras da banca (tecla `Q`)

> Pressione `Q` durante o Q&A só se ajudar a projetar ou consultar rapidamente as respostas. Pressione `Q` ou `Esc` para voltar ao slide em que você estava (no fecho, o Slide 8).

1. **Isso substitui a Seman, Limpurb ou Codesal?**
   Não. Ordena a rotina preventiva antes da chuva, usando as equipes existentes e deixando visível o limite de capacidade.
2. **Sem login no relato do cidadão, não vira spam ou foto falsa?**
   Um dispositivo confirma cada ponto no máximo 1 vez por dia (cookie); relatos a ≤30 m sugerem o ponto existente (e quem está fora da área do piloto seleciona o ponto tocando no mapa); o gestor valida/invalida com senha e nenhuma foto vai a público antes de aprovada.
3. **Os dados mostrados são reais?**
   Os 40 pontos e o histórico na Calçada são dados simulados (sempre sinalizados na faixa da tela). A previsão de chuva (maior acumulado em 24h nas próximas 48h) é real via Open-Meteo.
4. **De onde vieram os pesos 35 / 30 / 25 / 10?**
   São hipóteses iniciais transparentes em `lib/indice.ts`, ajustáveis pelo gestor conforme o piloto gera dados reais. Cada ponto mostra o cálculo linha a linha.
5. **E foto de rua alagada ou grade quebrada?**
   Rua alagada marca bocas de lobo a até 100 m como *"para verificação"* (com aviso fixo para não entrar na água). Grade quebrada vai para a fila separada de reparo estrutural, fora da rota de limpeza.
6. **Como evitar fechamento falso em campo sem estar no ponto?**
   Na tela `/campo`, o fechamento com foto do depois só libera direto quando a equipe está a até **50 m** do ponto. **Longe do local**, o sistema bloqueia o envio comum e exige **gestor logado** (`GESTOR_SENHA`) **e justificativa registrada**.
7. **Precisa de sensores IoT ou infraestrutura pesada?**
   Não. Roda em navegador e celular (foto redimensionada em canvas para até 1280 px JPEG, removendo EXIF/GPS). O piloto testa o fluxo na Calçada com 3 indicadores antes de escalar.
