# Тестування (лабораторна 8)

Юніт- та компонентні тести написані на **Vitest + React Testing Library** (jsdom).
Cypress залишається для e2e (`cypress/e2e`)

```bash
npm test
npm run test:watch
npm run test:coverage
```

- Тести лежать поруч із кодом: `Component.test.jsx`, `module.test.js`.
- Спільні хелпери — `src/test/utils.jsx` (рендер з Router/Auth/Cart/Account, сидінг localStorage).
- Пороги покриття (statements/lines/functions 90%, branches 85%) задані у `vite.config.js`;
  збірка тестів падає, якщо покриття нижче порогу.
- З покриття виключено: `src/main.jsx` (точка входу) та `src/components/**` — застарілі копії
  компонентів, які ніде не імпортуються (актуальні лежать у `src/modules/core`).
