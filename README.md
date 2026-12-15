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

