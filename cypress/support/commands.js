/// <reference types="cypress" />
import { USER } from './utils';

// Реєстрація через UI. Результат кешується через cy.session, тож у наступних тестах
// користувач вже «залогінений» без повторного проходження форми.
Cypress.Commands.add('registerUser', (user = USER) => {
  cy.session(['user', user.email], () => {
    cy.visit('/register');
    cy.get('#name').type(user.name);
    cy.get('#email').type(user.email);
    cy.get('#password').type(user.password);
    cy.get('#confirm').type(user.password);
    cy.get('input[name="terms"]').check();
    cy.contains('button', 'Зареєструватися').click();
    cy.location('pathname').should('eq', '/cabinet');
  });
});

// Додає збірку з каталогу в кошик за назвою картки.
Cypress.Commands.add('addBuildToCart', (name) => {
  cy.visit('/catalog');
  cy.contains('article', name).contains('button', 'У кошик').click();
});

// Лічильник у шапці (посилання «Кошик»).
Cypress.Commands.add('cartCount', () => cy.get('a[aria-label="Кошик"] span'));
