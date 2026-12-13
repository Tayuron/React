import { priceRe } from '../support/utils';

describe('Сторінка збірки', () => {
  beforeEach(() => cy.visit('/catalog/terminator-lite'));

  it('показує назву, характеристики та базову ціну', () => {
    cy.get('h1').should('contain.text', 'Ryzen™ 5 5500 RTX 3060');
    cy.contains('li', 'Відеокарта').should('contain.text', 'GeForce RTX 3060 12GB');
    cy.contains('li', 'Кількість ядер').should('contain.text', '10 ядер');
    cy.contains(/Ціна:/).invoke('text').should('match', priceRe(35999));
  });

  it('хлібні крихти повертають у каталог', () => {
    cy.get('nav:not([aria-label])').contains('a', 'Готові збірки').click();
    cy.location('pathname').should('eq', '/catalog');
  });

  it('вибір ОЗП і HDD перераховує ціну', () => {
    cy.get('#ram').select('Більше ОЗП (+2000 грн)');
    cy.contains(/Ціна:/).invoke('text').should('match', priceRe(37999));
    cy.get('#hdd').select('1TB HDD (+1500 грн)');
    cy.contains(/Ціна:/).invoke('text').should('match', priceRe(39499));
    cy.get('#ram').select('Базова ОЗП (+0 грн)');
    cy.contains(/Ціна:/).invoke('text').should('match', priceRe(37499));
  });

  it('додає в кошик конфігурацію з обраними опціями', () => {
    cy.get('#ram').select('Більше ОЗП (+2000 грн)');
    cy.get('#hdd').select('1TB HDD (+1500 грн)');
    cy.contains('button', 'У кошик').click();
    cy.contains('button', 'У кошику · 1').should('be.visible');
    cy.cartCount().should('have.text', '1');

    cy.visit('/cart');
    cy.contains('li', 'TERMINATOR-lite (Більше ОЗП, 1TB HDD)')
      .invoke('text')
      .should('match', priceRe(39499));
  });

  it('різні конфігурації однієї збірки — окремі позиції в кошику', () => {
    cy.contains('button', 'У кошик').click();
    cy.get('#hdd').select('2TB HDD (+2800 грн)');
    cy.contains('button', 'У кошик').click();
    cy.cartCount().should('have.text', '2');
    cy.visit('/cart');
    cy.get('ul li').filter(':contains("TERMINATOR-lite")').should('have.length', 2);
  });

  it('неіснуючий id показує повідомлення і посилання в каталог', () => {
    cy.visit('/catalog/unknown-build');
    cy.contains('h1', 'Збірку не знайдено').should('be.visible');
    cy.contains('a', 'До каталогу').click();
    cy.location('pathname').should('eq', '/catalog');
  });
});
