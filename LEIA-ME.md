# Minhas finanças

Controle do mês no estilo planilha. Cada pessoa entra com a conta Google e só vê e edita as próprias finanças. O administrador vê a soma de todos em "Todos".

## Como colocar no ar (tudo no plano grátis)

1. **Criar o projeto:** entre em https://console.firebase.google.com com a sua conta Google, toque em "Adicionar projeto" e siga os passos (pode desligar o Google Analytics).
2. **Ligar o login Google:** no menu, vá em Criação > Authentication > Começar > Google, ative e salve.
3. **Criar o banco:** vá em Criação > Firestore Database > Criar banco de dados, escolha a região `southamerica-east1` (São Paulo) e o modo de produção.
4. **Registrar o app web:** em Configurações do projeto (engrenagem) > Seus apps, toque no ícone `</>`, dê um nome e copie o bloco `firebaseConfig` para o arquivo `firebase-config.js`.
5. **Publicar o site no GitHub Pages:** no repositório, vá em Settings > Pages, escolha a branch principal do repositório (hoje `claude/trusting-darwin-hyryg4`) e a pasta `/ (root)`. O endereço fica `https://gugaftv01.github.io/Minhas-Finan-as-/`.
6. **Liberar o endereço no login:** no Firebase, em Authentication > Configurações > Domínios autorizados, adicione `gugaftv01.github.io`.
7. **Virar administrador:** abra o site, entre com a sua conta, toque no seu nome no topo e copie o "código de usuário". Cole esse código em `ADMIN_UIDS` no `firebase-config.js` e no lugar de `COLE_AQUI_SEU_CODIGO` no `firestore.rules`.
8. **Proteger os dados:** no Firebase, em Firestore Database > Regras, apague o que estiver lá, cole o conteúdo de `firestore.rules` e toque em Publicar.

Pronto: cada amigo abre o mesmo endereço, entra com a conta Google dele e já tem o próprio perfil.

## Onde ficam os dados

Cada pessoa tem um documento `usuarios/{código}` no Firestore com os títulos, subtítulos, valores de cada mês, devedores e salários.
