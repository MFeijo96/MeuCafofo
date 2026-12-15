# MeuCafofo — Plano do MVP mobile

Versão mobile do [Carmelo](https://github.com/MFeijo96/Carmelo) (Home Financial): app em pt-BR para entender os gastos mensais da casa.

## 1. O que o Carmelo faz (base do MVP)

- Despesas: data, descrição (1–120), valor em BRL (centavos inteiros, máx. R$ 999.999,99), forma de pagamento (`dinheiro`, `debito`, `credito`), recorrência (independente do pagamento), categoria ou "Automática".
- Importação de CSV: coluna `categoria` vazia segue para classificação; valor preenchido deve casar (sem acento/caixa) com exatamente uma categoria ativa, senão a linha é rejeitada (campo, valor e código); recorrência `sim`/`nao`; linhas inválidas não bloqueiam as válidas.
- Classificação: regras/palavras-chave → histórico de correções da casa → frequências globais → (opcional) LLM só em ambiguidade. Confiança 0,0–1,0; abaixo de 0,70 vai para revisão. Dados originais ficam separados dos derivados (classificações/insights).
- Categorias editáveis (criar, renomear, mesclar); taxonomia **plana** (SAD AD-08, sem pai/filho): Moradia, Alimentação, Transporte, Saúde, Educação, Contas da casa, Lazer, Dívidas, Pets, Cuidados pessoais, Entretenimento, Mercado, Restaurantes, Assinaturas e Outros (último e categoria de fallback). Nomes únicos; todas atribuíveis.
- Dashboard mensal: total, por categoria, por pagamento, recorrentes, variação mês a mês.
- Insights educativos em pt-BR, sem aconselhamento (investimento, imposto, crédito, "você pode pagar"), sempre com categoria/período/despesa de origem (EC-004: 100%); fallback determinístico.
- Exportar (CSV/JSON) e apagar dados; avaliação de acurácia (≥ 70% no dataset dourado).
- Fora do escopo: login, Open Finance, convites/papéis.

## 2. Decisões para o MVP mobile

| Tema | Decisão |
| --- | --- |
| Stack | Expo (React Native) + TypeScript, Expo Router. Decisão do responsável: app nativo, divergindo conscientemente do MRD/SAD do Carmelo (que previam PWA/híbrido e deixavam apps nativos fora do MVP web) |
| Dados | Offline-first, SQLite local (`expo-sqlite`); sem backend no MVP |
| Domínio | Módulos TypeScript puros e testados (normalização, classificação, agregação, avaliação), portados do backend Python |
| Dinheiro | Inteiros em centavos; parser de `1.234,56` |
| Insights | Templates determinísticos locais (equivale ao fallback do SAD); LLM opcional pós-MVP, só com projeção anonimizada, sem descrição/estabelecimento originais (AD-07) |
| Import/Export | `expo-document-picker` + `expo-file-system` + `expo-sharing` |
| Testes | Jest + jest-expo + React Native Testing Library |
| CI | GitHub Actions: typecheck, lint, testes |

## 3. Escopo do MVP

**Dentro (P0):**
1. Lançar despesa manual (validação, categoria ou Automática, recorrência).
2. Lista de despesas por mês, com filtro e correção de categoria.
3. Importar CSV (modelo documentado, erros por linha).
4. Classificação determinística + aprendizado por correções + fila "Revisar".
5. Categorias: criar, renomear, mesclar.
6. Dashboard mensal (total, categorias, pagamento, recorrentes, variação).
7. Insights mensais determinísticos com fontes.
8. Exportar CSV/JSON e apagar todos os dados.
9. Avaliação da classificação com dataset dourado (≥ 70%).

**Depois (P1/P2):** detecção de recorrência, LLM opcional, sincronização/nuvem, login e casa compartilhada, notificações, widget.

## 4. Arquitetura

```
app/                 telas (Expo Router): index (dashboard), despesas, nova, revisar, categorias, dados
src/domain/          tipos, dinheiro, normalização, classificação, agregação, insights, avaliação
src/data/            SQLite, migrações, repositórios
src/ui/              componentes e tema
tests/               unitários do domínio e de componentes
data/                dataset dourado e CSV de exemplo
```

Modelo preparado para o futuro: `household_id`, timestamps e versão de esquema em todo registro; usuários e papéis (admin/member/viewer) só pós-MVP.

Regras: domínio sem dependência de React/Expo; repositórios atrás de interfaces (permite sincronização futura); toda aritmética em centavos.

## 5. Fases

1. **Fundação** — projeto Expo, TypeScript estrito, lint, Jest, CI; tema e navegação com abas.
2. **Domínio** — dinheiro/datas, modelos, taxonomia semente, regras de classificação, agregação; testes.
3. **Persistência** — SQLite, migrações, repositórios; seed de categorias.
4. **Despesas** — formulário, lista mensal, correção de categoria e aprendizado.
5. **Importação CSV** — *adiada por decisão do usuário (fora do MVP atual)*.
6. **Dashboard e insights** — gráficos simples, comparação mensal, textos com fontes.
7. **Dados e avaliação** — exportar/apagar, avaliação com dataset dourado.
8. **Acabamento** — acessibilidade, estados vazios/erro, ícone/splash, build de teste (EAS/APK).

## 6. Critérios de aceite

- Fluxo completo offline: lançar → classificar → corrigir → ver dashboard → exportar → apagar.
- Importação reporta linhas válidas e rejeitadas com mensagem em português.
- Acurácia ≥ 70% no dataset dourado, em teste automatizado.
- Textos neutros, sem aconselhamento financeiro; aviso de dados fictícios/locais.
- CI verde; funciona em Android e iOS (Expo Go).

## 7. Riscos

- Classificação sem LLM pode ter menor cobertura → mitigar com regras por palavra-chave e aprendizado local.
- Dados reais no aparelho: o Carmelo é local/demo com dados sintéticos (SAD AD-06); manter aviso visível e exportar/apagar desde o início.
- Variedade de CSVs → modelo oficial + mapeamento claro de erros.
- Perda de dados ao desinstalar → exportação fácil; sincronização na pós-MVP.
