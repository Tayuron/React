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

# E2E-тести (лабораторна 9)

E2E-тести написані на **Cypress** (`cypress/e2e/*.cy.js`) і проходять застосунок так, як це робить користувач у браузері.

```bash
npm run test:e2e   # піднімає vite dev-сервер і запускає всі спеки headless
npm run cy:open    # інтерактивний режим Cypress
```

| Спек                 | Що перевіряє                                                               |
| -------------------- | -------------------------------------------------------------------------- |
| `navigation.cy.js`   | головна, меню, логотип, 404                                                |
| `catalog.cy.js`      | каталог і комплектуючі: пошук, ціна, чекбокси, скидання фільтрів           |
| `product.cy.js`      | сторінка збірки: опції ОЗП/HDD, перерахунок ціни, додавання в кошик        |
| `cart.cy.js`         | кошик: кількість, видалення, очищення, збереження після reload             |
| `auth.cy.js`         | реєстрація (валідація), вхід, вихід, «запамʼятати мене», захищені маршрути |
| `checkout.cy.js`     | повний сценарій замовлення, форма доставки                                 |
| `favorites.cy.js`    | обране для гостя та користувача                                            |
| `configurator.cy.js` | вибір комплектуючих, пошук/бренд, `?build=`                                |

- Стан застосунку живе у `localStorage`, а Cypress очищає його перед кожним тестом — тести незалежні.
- `cy.registerUser()` (`cypress/support/commands.js`) реєструє користувача через UI й кешує сесію через `cy.session`.
- Ціни порівнюються регулярками (`priceRe` у `cypress/support/utils.js`), бо `toLocaleString('uk-UA')` ставить нерозривні пробіли.
