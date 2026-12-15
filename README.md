# MeuCafofo

Versão mobile do [Carmelo](https://github.com/MFeijo96/Carmelo): app em português para entender os gastos mensais da casa. Um único código-fonte (Expo/React Native + TypeScript) para iOS e Android.

Status: MVP concluído (fases 1–4, 6, 7 e 8) (fundação, domínio, SQLite, despesas, resumo, insights, categorias, exportação e exclusão de dados). Importação de CSV adiada. Veja o [plano do MVP](PLANO.md).

## Desenvolvimento

Requer Node.js LTS.

```bash
npm install
npm start          # Expo; abra com o Expo Go (Android/iOS)
npm run typecheck
npm run lint
npm test
```

Telas ficam em `src/app/` (Expo Router); componentes em `src/ui/`. Use apenas dados fictícios.

## Build (EAS)

Um único código-fonte gera Android e iOS. Com uma conta Expo: `npx eas-cli build --platform android --profile preview` gera um APK de teste. Para iOS e publicação nas lojas são necessárias contas Apple/Google.

## Atualizações de teste pela internet

A aplicação está vinculada ao projeto EAS `@mfeijo96/meucafofo`. Para ativar as atualizações:

1. Crie um token em https://expo.dev/settings/access-tokens e cadastre-o no GitHub como secret de Actions chamado `EXPO_TOKEN`. Não envie o token pelo Telegram nem o inclua no repositório.
2. Crie e instale um novo APK com `npx eas-cli build --platform android --profile preview`. O Expo Go e APKs anteriores não recebem essas atualizações.
3. Após integrar o workflow `.github/workflows/update-preview.yml` na branch padrão, use **Actions → Publicar atualização de teste → Run workflow** e selecione a branch enviada ao GitHub. O workflow valida o código e publica apenas no canal `preview`; alterações locais não enviadas não são incluídas.
4. Com internet no celular, feche e reabra o app até duas vezes para baixar e aplicar a atualização.

A política `fingerprint` evita aplicar atualizações com código nativo incompatível. Nesse caso, é necessário gerar e instalar outro APK. A publicação pelo Telegram e a hospedagem do bot na VPS ainda precisam ser implementadas e configuradas.

