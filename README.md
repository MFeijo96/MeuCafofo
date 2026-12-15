# MeuCafofo

Versão mobile do [Carmelo](https://github.com/MFeijo96/Carmelo): app em português para entender os gastos mensais da casa. Um único código-fonte (Expo/React Native + TypeScript) para iOS e Android.

Status: fases 1–4, 6 e 7 concluídas (fundação, domínio, SQLite, despesas, resumo, insights, categorias, exportação e exclusão de dados). Importação de CSV adiada. Veja o [plano do MVP](PLANO.md).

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
