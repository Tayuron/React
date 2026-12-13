import { priceRe } from '../support/utils';

describe('Конфігуратор', () => {
  beforeEach(() => cy.visit('/configurator'));

  const summary = () => cy.get('aside[aria-label="Ваша збірка"]');

  it('на старті нічого не обрано, купити неможливо', () => {
    cy.contains('h1', 'Збери свого звіра сам!').should('be.visible');
    summary().contains('Обрано 0').should('exist');
    summary().contains('button', 'Купити').should('be.disabled');
    summary().contains('Оберіть обовʼязкові компоненти').should('be.visible');
    summary().find('strong').last().invoke('text').should('match', priceRe(0));
  });

  it('вибір процесора оновлює підсумок і суму', () => {
    cy.get('button[aria-label="Обрати AMD Ryzen 5 5500"]').click();
    cy.get('button[aria-label="Прибрати AMD Ryzen 5 5500"]').should(
      'have.attr',
      'aria-pressed',
      'true',
    );
    summary().contains('li', 'Процесор').should('contain.text', 'AMD Ryzen 5 5500');
    summary().contains('Обрано 1').should('exist');
    summary().contains('div', 'Загальна сума').invoke('text').should('match', priceRe(4999));
  });

  it('повторний клік по вибраному компоненту знімає вибір', () => {
    cy.get('button[aria-label="Обрати AMD Ryzen 5 5500"]').click();
    cy.get('button[aria-label="Прибрати AMD Ryzen 5 5500"]').click();
    summary().contains('li', 'Процесор').should('contain.text', 'Не обрано');
  });

  it('хрестик у «поточному виборі» прибирає компонент', () => {
    cy.get('button[aria-label="Обрати AMD Ryzen 5 5500"]').click();
    cy.get('button[aria-label="Прибрати: AMD Ryzen 5 5500"]').click();
    summary().contains('Обрано 0').should('exist');
  });

  it('перемикання категорій показує інші компоненти', () => {
    cy.get('nav[aria-label="Категорії компонентів"]').contains('button', 'Кулер').click();
    cy.get('section[aria-label="Кулер"]').should('be.visible');
    cy.get('nav[aria-label="Категорії компонентів"]')
      .contains('button', 'Кулер')
      .should('have.attr', 'aria-current', 'true');
  });

  it('пошук і фільтр за брендом звужують список', () => {
    cy.get('input[aria-label="Пошук"]').type('7800X3D');
    cy.get('button[aria-label^="Обрати"]').should('have.length', 1);
    cy.get('input[aria-label="Пошук"]').clear().type('zzzzzz');
    cy.contains('Нічого не знайдено.').should('be.visible');
    cy.get('input[aria-label="Пошук"]').clear();
    cy.get('[role="group"][aria-label="Бренд"]').contains('button', 'Intel').click();
    cy.get('button[aria-label^="Обрати AMD"]').should('not.exist');
    cy.get('button[aria-label^="Обрати Intel"]').should('have.length.at.least', 1);
  });

  it('кнопка «Очистити» скидає всю збірку', () => {
    cy.get('button[aria-label="Обрати AMD Ryzen 5 5500"]').click();
    summary().contains('button', 'Очистити').click();
    summary().contains('Обрано 0').should('exist');
    summary().contains('button', 'Очистити').should('be.disabled');
  });

  it('збірку можна відновити з посилання ?build=', () => {
    cy.visit('/configurator?build=cpu-1');
    summary().contains('li', 'Процесор').should('contain.text', 'AMD Ryzen 5 5500');
    summary().contains('Обрано 1').should('exist');
  });
});
