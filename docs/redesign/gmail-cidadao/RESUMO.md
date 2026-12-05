# Redesign do cidadão e do campo

Padrão claro no celular: fundo `#f6f8fc`, cartões brancos, borda `#e0e3e7`, ação em pílula `#0b57d0`. Sem blur, gradiente ou brilho. `/login` ficou com o auth-front; esta branch não trata o redirecionamento.

Conferido no celular 390×844, sem rolagem horizontal e com alvos de 48 px:

- `/relatar` passos 1 a 4 (foto de teste e toque no mapa; o relato não foi enviado).
- `/protocolo/DP-XXXX` mostra “Protocolo não encontrado”.
- `/campo` e `/campo/17` (nota 60; o fechamento não foi enviado).

`/qr` em 1366×768 e 1280×720 cabe inteiro: QR de 420 px, URL e o aviso “Não entre na água nem se arrisque pela foto.”

Prints: `relatar-passo-1.png` a `relatar-passo-4.png`, `protocolo.png`, `campo.png`, `campo-17.png`, `qr-1280x720.png`.

A ref `origin/Syorl/design-gmail` não foi publicada. Os tokens entraram por `origin/design-gmail`: Roboto e as variáveis em `app/globals.css`. O visual do cidadão e do campo desta branch foi mantido no conflito.

Para o popup sobre o mapa, o conteúdo sai com `emDialogo` (esconde faixa e cabeçalho da página):

- `components/relatar/Relatar.tsx`
- `components/protocolo/Protocolo.tsx`
- `components/qr/QrProjetor.tsx`
- `components/campo/ListaCampo.tsx`
- `components/campo/FechamentoCampo.tsx`

Carregando usa esqueleto. Erro traz “Tentar de novo”. Sucesso do relato e do fechamento continua no snackbar. Os links internos usam `next/link`.
