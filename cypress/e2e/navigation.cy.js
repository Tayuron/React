describe('Навігація', () => {
  beforeEach(() => cy.visit('/'));

  it('головна показує банер, заголовок і кнопки', () => {
    cy.get('img[alt="Готові збірки зі знижками"]').should('be.visible');
    cy.get('h1').should('contain.text', 'ЗБИРАЄМО ПК');
    cy.contains('a', 'ПЕРЕГЛЯНУТИ КАТАЛОГ').should('have.attr', 'href', '/catalog');
    cy.contains('a', 'КОНФІГУРАТОР').should('have.attr', 'href', '/configurator');
  });

  it('кнопка «Переглянути каталог» веде в каталог', () => {
    cy.contains('a', 'ПЕРЕГЛЯНУТИ КАТАЛОГ').click();
    cy.location('pathname').should('eq', '/catalog');
    cy.get('h1').should('have.text', 'Готові збірки');
  });

  [
    ['Готові збірки', '/catalog', 'Готові збірки'],
    ['Конфігуратор', '/configurator', 'Збери свого звіра сам!'],
    ['Комплектуючі', '/components', 'Комплектуючі'],
    ['Периферія', '/peripherals', 'Геймерська периферія'],
  ].forEach(([label, path, heading]) => {
    it(`пункт меню «${label}» відкриває ${path}`, () => {
      cy.get('nav[aria-label="Головна навігація"]').contains('a', label).click();
      cy.location('pathname').should('eq', path);
      cy.get('h1').should('contain.text', heading);
    });
  });

  it('логотип повертає на головну', () => {
    cy.visit('/catalog');
    cy.get('img[alt="МАГАЗИК"]').click();
    cy.location('pathname').should('eq', '/');
  });

  it('іконка кошика веде в порожній кошик', () => {
    cy.get('a[aria-label="Кошик"]').click();
    cy.location('pathname').should('eq', '/cart');
    cy.contains('h1', 'Кошик порожній').should('be.visible');
  });

  it('гість бачить кнопку «Увійти»', () => {
    cy.contains('a', 'Увійти').click();
    cy.location('pathname').should('eq', '/login');
  });

  it('неіснуюча сторінка показує 404 з посиланням на головну', () => {
    cy.visit('/no-such-page');
    cy.contains('h1', '404').should('be.visible');
    cy.contains('h2', 'Сторінку не знайдено').should('be.visible');
    cy.contains('a', 'Повернутися на головну').click();
    cy.location('pathname').should('eq', '/');
  });
});
