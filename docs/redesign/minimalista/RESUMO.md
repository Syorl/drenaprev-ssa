# Resumo do redesign (madrugada de 05/12)

1. Revisão em 1366 e 390 apontou o que soava "feito por IA": 6 caixas para 6 números, ícone em todo rótulo, pílulas, painel do ponto repetindo os fatores, cartão dentro de cartão.
2. Entre 3 direções, venceu "o mapa é a tela": fundo claro, sem sombra, raio ≤ 8 px, Public Sans, números em texto; depois o usuário trocou as cores pela paleta Codesal (só cores, sem marca oficial).
3. Entraram no master: tokens Codesal, barra azul com filete laranja, contadores em texto, simulador e curva em tabela, painel do ponto em lista, triagem, relatar, protocolo, campo, QR e pitch.
4. A Vercel antiga bateu 100 deploys/dia; a produção passou para https://drenaprev-ssa-seven.vercel.app (deploy manual pela CLI) e o mapa voltou ao OpenStreetMap em cinza porque a CARTO passou a exigir chave.
5. Fora do ar: auth-front (login por CPF, proxy fecha o mapa) e modais (mexem em telas de outros donos); checar-demo segue 7/7.
