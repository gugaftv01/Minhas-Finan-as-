# Minhas finanças

Controle das contas do mês: quanto falta pagar, o que vence primeiro e o que está atrasado.
Quem abre pela primeira vez responde 10 perguntas e a página já sai montada.

Endereço: https://gugaftv01.github.io/Minhas-Finan-as-/

Sem configurar nada, os dados ficam só no navegador de quem usa.
Com o Firebase configurado, cada pessoa entra com a conta Google (em Configurações > Conta Google)
e os dados ficam na nuvem. Cada pessoa só vê os próprios dados.

## Ligar o banco de dados (plano grátis)

1. **Criar o projeto:** em https://console.firebase.google.com, toque em "Adicionar projeto" e siga os passos.
2. **Ligar o login Google:** Criação > Authentication > Começar > Google, ative e salve.
3. **Criar o banco:** Criação > Firestore Database > Criar banco de dados, região `southamerica-east1`, modo de produção.
4. **Registrar o app web:** Configurações do projeto > Seus apps > ícone `</>`. Copie o bloco `firebaseConfig` para o arquivo `firebase-config.js`.
5. **Liberar o endereço:** Authentication > Configurações > Domínios autorizados > adicionar `gugaftv01.github.io`.
6. **Proteger os dados:** Firestore Database > Regras, cole o conteúdo de `firestore.rules` e toque em Publicar.

## Onde ficam os dados

Cada pessoa tem um documento `usuarios/{código}` no Firestore com tudo o que lançou.

## Arquivos

- `index.html`: a estrutura da página.
- `style.css`: o visual.
- `app.js`: o funcionamento da página.
- `nuvem.js`: o login Google e o salvamento no Firebase.
- `sw.js`: guarda os arquivos no aparelho para abrir rápido, mesmo com a internet lenta.

## Notificações no celular (em teste)

- No site, a parte fica escondida: aparece com `?notificacoes=teste` no endereço ou com 5 toques no título "Minhas finanças".
- Só recebe quem toca em "Ativar notificações" e permite. O código do aparelho fica em `notificacoes/{código}` (regra no `firestore.rules`).
- O envio é feito pelo GitHub Actions (`.github/workflows/notificacoes.yml` e `scripts/notificacoes.mjs`), com a mesma chave `FIREBASE_SERVICE_ACCOUNT` do lembrete por e-mail.
- No modo teste, só manda para o e-mail do secret `NOTIF_TESTE_EMAIL`.
- No iPhone, só funciona com o site na Tela de Início (iOS 16.4 ou mais novo).
