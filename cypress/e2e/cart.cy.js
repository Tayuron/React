import { priceRe } from '../support/utils';

describe('Кошик', () => {
  it('порожній кошик має посилання на каталог', () => {
    cy.visit('/cart');
    cy.contains('h1', 'Кошик порожній').should('be.visible');
    cy.contains('a', 'До каталогу').click();
    cy.location('pathname').should('eq', '/catalog');
  });

  it('додавання з каталогу оновлює кнопку, лічильник і кошик', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.contains('article', 'TERMINATOR-lite').should('contain.text', 'У кошику · 1');
    cy.cartCount().should('have.text', '1');

    cy.get('a[aria-label="Кошик"]').click();
    cy.contains('h1', 'Кошик').should('be.visible');
    cy.contains('li', 'TERMINATOR-lite').invoke('text').should('match', priceRe(35999));
    cy.contains('p', 'До сплати').invoke('text').should('match', priceRe(35999));
  });

  it('повторне додавання збільшує кількість', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.contains('article', 'TERMINATOR-lite').contains('button', 'У кошику').click();
    cy.contains('article', 'TERMINATOR-lite').should('contain.text', 'У кошику · 2');
    cy.cartCount().should('have.text', '2');
  });

  it('кнопки +/− змінюють кількість і суму', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.visit('/cart');
    cy.get('button[aria-label="Більше"]').click();
    cy.contains('li', 'TERMINATOR-lite').invoke('text').should('match', priceRe(71998));
    cy.contains('p', 'Товарів').should('contain.text', '2');
    cy.contains('p', 'До сплати').invoke('text').should('match', priceRe(71998));

    cy.get('button[aria-label="Менше"]').click();
    cy.contains('p', 'До сплати').invoke('text').should('match', priceRe(35999));
  });

  it('зменшення кількості до нуля видаляє позицію', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.visit('/cart');
    cy.get('button[aria-label="Менше"]').click();
    cy.contains('h1', 'Кошик порожній').should('be.visible');
  });

  it('сума враховує кілька різних товарів', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.contains('article', 'JAG-PANZER').contains('button', 'У кошик').click();
    cy.visit('/cart');
    cy.contains('p', 'До сплати').invoke('text').should('match', priceRe(81998));
    cy.contains('p', 'Товарів').should('contain.text', '2');
  });

  it('кнопка «×» видаляє лише потрібну позицію', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.contains('article', 'JAG-PANZER').contains('button', 'У кошик').click();
    cy.visit('/cart');
    cy.get('button[aria-label="Видалити TERMINATOR-lite"]').click();
    cy.contains('li', 'TERMINATOR-lite').should('not.exist');
    cy.contains('li', 'JAG-PANZER').should('be.visible');
  });

  it('«Очистити кошик» повністю його спорожнює', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.visit('/cart');
    cy.contains('button', 'Очистити кошик').click();
    cy.contains('h1', 'Кошик порожній').should('be.visible');
    cy.cartCount().should('have.text', '0');
  });

  it('кошик зберігається після перезавантаження сторінки', () => {
    cy.addBuildToCart('JAG-PANZER');
    cy.reload();
    cy.cartCount().should('have.text', '1');
    cy.visit('/cart');
    cy.contains('li', 'JAG-PANZER').should('be.visible');
  });

  it('гість бачить підказку про вхід для оформлення', () => {
    cy.addBuildToCart('TERMINATOR-lite');
    cy.visit('/cart');
    cy.contains('Щоб оформити замовлення').should('be.visible');
    cy.contains('a', 'Оформити замовлення').should('have.attr', 'href', '/login');
  });
});
