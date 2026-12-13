import { priceRe } from '../support/utils';

describe('Каталог готових збірок', () => {
  beforeEach(() => cy.visit('/catalog'));

  it('показує всі збірки та їхню кількість', () => {
    cy.get('article').should('have.length', 2);
    cy.contains('Знайдено товарів: 2').should('be.visible');
    cy.contains('article', 'TERMINATOR-lite').should('contain.text', 'Ryzen™ 5 5500');
    cy.contains('article', 'TERMINATOR-lite').invoke('text').should('match', priceRe(35999));
    cy.contains('article', 'JAG-PANZER').invoke('text').should('match', priceRe(45999));
  });

  it('пошук за назвою фільтрує список', () => {
    cy.get('input[aria-label="Пошук за назвою"]').type('terminator');
    cy.get('article').should('have.length', 1).and('contain.text', 'TERMINATOR-lite');
    cy.contains('Знайдено товарів: 1').should('be.visible');
  });

  it('фільтр за ціною «від» залишає лише дорожчі збірки', () => {
    cy.get('input[aria-label="Ціна від"]').type('40000');
    cy.get('article').should('have.length', 1).and('contain.text', 'JAG-PANZER');
  });

  it('фільтр за ціною «до» залишає лише дешевші збірки', () => {
    cy.get('input[aria-label="Ціна до"]').type('40000');
    cy.get('article').should('have.length', 1).and('contain.text', 'TERMINATOR-lite');
  });

  it('фільтр-чекбокс за процесором працює і знімається', () => {
    cy.contains('label', 'Intel Core i5').find('input').check();
    cy.get('article').should('have.length', 1).and('contain.text', 'JAG-PANZER');
    cy.contains('label', 'Intel Core i5').find('input').uncheck();
    cy.get('article').should('have.length', 2);
  });

  it('якщо нічого не знайдено — показує порожній стан і дозволяє скинути фільтри', () => {
    cy.get('input[aria-label="Пошук за назвою"]').type('zzzzzz');
    cy.get('article').should('not.exist');
    cy.contains('За вашими фільтрами нічого не знайдено.').should('be.visible');
    cy.contains('button', 'Скинути фільтри').click();
    cy.get('article').should('have.length', 2);
    cy.get('input[aria-label="Пошук за назвою"]').should('have.value', '');
  });

  it('кнопка «Скинути» в сайдбарі очищає активні фільтри', () => {
    cy.contains('button', /^Скинути$/).should('not.exist');
    cy.get('input[aria-label="Ціна від"]').type('40000');
    cy.contains('button', /^Скинути$/).click();
    cy.get('article').should('have.length', 2);
    cy.get('input[aria-label="Ціна від"]').should('have.value', '');
  });

  it('клік по назві відкриває сторінку збірки', () => {
    cy.contains('article', 'JAG-PANZER').find('h3').click();
    cy.location('pathname').should('eq', '/catalog/jag-panzer');
    cy.get('h1').should('contain.text', 'i5 14400F');
  });
});

describe('Комплектуючі', () => {
  beforeEach(() => cy.visit('/components'));

  it('пошук знаходить товар і додає його в кошик', () => {
    cy.get('input[aria-label="Пошук за назвою"]').type('Samsung 990');
    cy.get('article').should('have.length.at.least', 1);
    cy.contains('article', 'Samsung 990 Pro 2TB').contains('button', 'У кошик').click();
    cy.contains('article', 'Samsung 990 Pro 2TB').should('contain.text', 'У кошику · 1');
    cy.cartCount().should('have.text', '1');
  });

  it('фільтр за виробником звужує список', () => {
    cy.get('article').then(($all) => {
      const total = $all.length;
      cy.contains('fieldset', 'Виробник').find('input[type="checkbox"]').first().check();
      cy.get('article').should('have.length.at.most', total);
      cy.get('article').should('have.length.at.least', 1);
    });
  });
});
