describe('Обране', () => {
  it('гість при натисканні на серце потрапляє на вхід, а після входу — назад у каталог', () => {
    cy.visit('/catalog');
    cy.contains('article', 'TERMINATOR-lite').find('button[aria-label="Додати в обране"]').click();
    cy.location('pathname').should('eq', '/login');

    cy.contains('a', 'Зареєструватися').click();
    cy.get('#name').type('Іван Франко');
    cy.get('#email').type('ivan@example.com');
    cy.get('#password').type('Passw0rd!123');
    cy.get('#confirm').type('Passw0rd!123');
    cy.get('input[name="terms"]').check();
    cy.contains('button', 'Зареєструватися').click();
    cy.location('pathname').should('eq', '/catalog');
  });

  context('з авторизованим користувачем', () => {
    beforeEach(() => {
      cy.registerUser();
      cy.visit('/catalog');
    });

    it('додає й прибирає товар з обраного', () => {
      cy.contains('article', 'TERMINATOR-lite')
        .find('button[aria-label="Додати в обране"]')
        .should('have.attr', 'aria-pressed', 'false')
        .click();
      cy.contains('article', 'TERMINATOR-lite')
        .find('button[aria-label="Прибрати з обраного"]')
        .should('have.attr', 'aria-pressed', 'true')
        .click();
      cy.contains('article', 'TERMINATOR-lite')
        .find('button[aria-label="Додати в обране"]')
        .should('exist');
    });

    it('обрані товари видно в кабінеті та лічильнику меню', () => {
      cy.contains('article', 'JAG-PANZER').find('button[aria-label="Додати в обране"]').click();
      cy.visit('/cabinet/favorites');
      cy.contains('li', 'JAG-PANZER').should('be.visible');
      cy.contains('a', 'Обрані товари').find('small').should('have.text', '1');
    });

    it('обране зберігається після перезавантаження', () => {
      cy.contains('article', 'JAG-PANZER').find('button[aria-label="Додати в обране"]').click();
      cy.reload();
      cy.contains('article', 'JAG-PANZER')
        .find('button[aria-label="Прибрати з обраного"]')
        .should('exist');
    });

    it('з обраного можна додати товар у кошик і видалити його', () => {
      cy.contains('article', 'JAG-PANZER').find('button[aria-label="Додати в обране"]').click();
      cy.visit('/cabinet/favorites');
      cy.contains('li', 'JAG-PANZER').contains('button', 'У кошик').click();
      cy.cartCount().should('have.text', '1');
      cy.get('button[aria-label="Прибрати JAG-PANZER з обраного"]').click();
      cy.contains('Обраного ще немає').should('be.visible');
    });

    it('порожнє обране показує підказку', () => {
      cy.visit('/cabinet/favorites');
      cy.contains('Обраного ще немає').should('be.visible');
      cy.contains('a', 'До каталогу').should('have.attr', 'href', '/catalog');
    });
  });
});
