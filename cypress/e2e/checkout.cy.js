import { DELIVERY, USER, priceRe } from '../support/utils';

const fillDelivery = (d = DELIVERY) => {
  cy.get('#name').clear().type(d.name);
  cy.get('#phone').clear().type(d.phone);
  cy.get('#city').clear().type(d.city);
  cy.get('#address').clear().type(d.address);
};

describe('Оформлення замовлення', () => {
  it('повний сценарій: кошик → реєстрація → доставка → оплата → замовлення в кабінеті', () => {
    // 1. гість додає збірку і йде оформлювати
    cy.addBuildToCart('TERMINATOR-lite');
    cy.visit('/cart');
    cy.contains('a', 'Оформити замовлення').click();
    cy.location('pathname').should('eq', '/login');
    cy.contains('Увійдіть, щоб продовжити.').should('be.visible');

    // 2. реєструється — і повертається на сторінку оплати, кошик зберігся
    cy.contains('a', 'Зареєструватися').click();
    cy.location('pathname').should('eq', '/register');
    cy.get('#name').type(USER.name);
    cy.get('#email').type(USER.email);
    cy.get('#password').type(USER.password);
    cy.get('#confirm').type(USER.password);
    cy.get('input[name="terms"]').check();
    cy.contains('button', 'Зареєструватися').click();
    cy.location('pathname').should('eq', '/requisites');
    cy.cartCount().should('have.text', '1');
    cy.contains('p', 'До сплати').invoke('text').should('match', priceRe(35999));

    // 3. без даних доставки оформити не можна
    cy.contains('Спершу вкажіть дані доставки').should('be.visible');
    cy.contains('button', 'Я оплатив(ла), оформити замовлення').should('be.disabled');

    // 4. заповнює доставку в кабінеті
    cy.contains('a', 'кабінеті').click();
    cy.location('pathname').should('eq', '/cabinet');
    cy.contains('button', 'Вказати').click();
    fillDelivery();
    cy.contains('button', 'Зберегти').click();
    cy.contains('Київ, Відділення № 25').should('be.visible');

    // 5. оплата і підтвердження
    cy.visit('/requisites');
    cy.contains('Тарас Шевченко, +380501234567').should('be.visible');
    cy.contains('button', 'Я оплатив(ла), оформити замовлення').should('be.enabled').click();

    // 6. замовлення в кабінеті, кошик порожній
    cy.location('pathname').should('eq', '/cabinet');
    cy.contains('Очікує підтвердження оплати').should('be.visible');
    cy.contains('article', 'TERMINATOR-lite').invoke('text').should('match', priceRe(35999));
    cy.cartCount().should('have.text', '0');

    cy.contains('a', 'Історія замовлень').click();
    cy.location('pathname').should('eq', '/cabinet/orders');
    cy.get('article').should('have.length', 1).and('contain.text', 'TERMINATOR-lite');
  });

  context('з авторизованим користувачем', () => {
    beforeEach(() => cy.registerUser());

    it('сторінка оплати з порожнім кошиком пропонує повернутись у каталог', () => {
      cy.visit('/requisites');
      cy.contains('Нічого оплачувати').should('be.visible');
      cy.contains('a', 'До каталогу').click();
      cy.location('pathname').should('eq', '/catalog');
    });

    it('на сторінці оплати показано адреси USDT із кнопками копіювання', () => {
      cy.addBuildToCart('JAG-PANZER');
      cy.visit('/requisites');
      cy.contains('h1', 'Оплата').should('be.visible');
      cy.get('code').should('have.length.at.least', 1);
      cy.get('button').filter(':contains("Копіювати")').should('have.length.at.least', 1);
      cy.contains('a', 'Змінити замовлення').should('have.attr', 'href', '/cart');
    });

    it('форма доставки валідує поля', () => {
      cy.visit('/cabinet');
      cy.contains('Адресу доставки ще не вказано').should('be.visible');
      cy.contains('button', 'Вказати').click();
      cy.get('#name').clear();
      cy.get('#phone').type('123');
      cy.contains('button', 'Зберегти').click();
      cy.contains('Вкажіть імʼя отримувача').should('be.visible');
      cy.contains('Введіть коректний номер телефону').should('be.visible');
      cy.contains('Вкажіть місто').should('be.visible');
      cy.contains('Вкажіть відділення або адресу').should('be.visible');
    });

    it('скасування редагування не зберігає зміни', () => {
      cy.visit('/cabinet');
      cy.contains('button', 'Вказати').click();
      cy.get('#city').type('Львів');
      cy.contains('button', 'Скасувати').click();
      cy.contains('Адресу доставки ще не вказано').should('be.visible');
    });

    it('збережена доставка підставляється у форму при зміні', () => {
      cy.visit('/cabinet');
      cy.contains('button', 'Вказати').click();
      fillDelivery();
      cy.get('#carrier').select('Укрпошта');
      cy.contains('button', 'Зберегти').click();
      cy.contains('Укрпошта').should('be.visible');
      cy.contains('button', 'Змінити').click();
      cy.get('#city').should('have.value', 'Київ');
      cy.get('#carrier').should('have.value', 'Укрпошта');
    });
  });
});
