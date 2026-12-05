# Pedido do usuário (02h): identidade Prefeitura de Salvador / Codesal

Substitui a paleta Gmail. Mantém as regras minimalistas do SPEC (sem sombra fora de popup, raio ≤ 8 px, sem ícone decorativo, pesos 400/500/600).
Limite: só as CORES institucionais. Não usar brasão, logotipo, nome ou selo da Prefeitura/Codesal (o produto é nosso, é uma proposta para eles; não pode parecer site oficial).

## UI
- Barra superior fina azul #0B5FA8, texto branco. Logo abaixo, filete laranja #F26522 de 3 px. Cabeçalho branco, texto #1F2937.
- Primária/links/ativo #0B5FA8 (hover #084B85); secundária ciano #008CC9.
- Laranja #F26522 SÓ no filete e no botão "Enviar relato". Nunca em fundos ou cartões.
- Fundo #F4F6F8, cartões #FFFFFF, bordas #D8E0EA, texto #1F2937, secundário #526071, neutro #6E757C.

## Mapa (Leaflet)
- Tiles CartoDB Positron: https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png, com atribuição "© OpenStreetMap © CARTO".
- Marcadores com borda branca 2 px: crítico #C62828 (descoberto: anel externo tracejado #1F2937), atenção #D97706, controlado #2E7D32, reparo #6A1B9A. Estas 4 passam a ser as cores de status em TODO o app (painel, legenda, campo, relatório, pitch).
- Rota azul #0B5FA8, 4 px. Rua alagada: rgba(0,140,201,.22) com borda #008CC9.

## Limpeza
- Trocar o monograma "DP" por um ícone SVG simples (gota/drenagem), em public/brand.
- Cabeçalho: só "DrenaPrev SSA", "Piloto Calçada" e selo discreto "Dados simulados". Sem slogan.
- Menos "·", "—", "→" e parênteses em botões ("QR Code", "Chuva em 24h").
- Curva de equipes: tabela compacta Equipes | Cobertos | Descobertos, em vez de linhas com seta.
- Estado "Calculando cobertura…" antes de mostrar 0 descobertos. Sem botões redundantes.

Números e regras da demo continuam iguais.
