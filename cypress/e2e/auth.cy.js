import { USER } from '../support/utils';

const fillRegister = ({ name, email, password, confirm = password, terms = true }) => {
  if (name) cy.get('#name').type(name);
  if (email) cy.get('#email').type(email);
  if (password) cy.get('#password').type(password);
  if (confirm) cy.get('#confirm').type(confirm);
  if (terms) cy.get('input[name="terms"]').check();
};
const submitRegister = () => cy.contains('button', 'Зареєструватися').click();

const logout = () => {
  cy.visit('/cabinet');
  cy.contains('button', 'Вийти з акаунта').click();
};

describe('Реєстрація', () => {
  beforeEach(() => cy.visit('/register'));

  it('порожня форма показує помилки по всіх полях', () => {
    submitRegister();
    cy.contains('мінімум 2 символи').should('be.visible');
    cy.contains('Введіть коректний email').should('be.visible');
    cy.contains('щонайменше 8 символів').should('be.visible');
    cy.contains('Потрібна згода з умовами').should('be.visible');
    cy.location('pathname').should('eq', '/register');
  });

  it('некоректний email відхиляється', () => {
    fillRegister({ ...USER, email: 'not-an-email' });
    submitRegister();
    cy.contains('Введіть коректний email').should('be.visible');
    cy.get('#email').should('have.attr', 'aria-invalid', 'true');
  });

  it('короткий пароль відхиляється', () => {
    fillRegister({ ...USER, password: '1234567' });
    submitRegister();
    cy.contains('щонайменше 8 символів').should('be.visible');
  });

  it('різні паролі не проходять перевірку', () => {
    fillRegister({ ...USER, confirm: 'Another-pass1' });
    submitRegister();
    cy.contains('Паролі не збігаються').should('be.visible');
  });

  it('без згоди з умовами реєстрація неможлива', () => {
    fillRegister({ ...USER, terms: false });
    submitRegister();
    cy.contains('Потрібна згода з умовами').should('be.visible');
  });

  it('кнопка «око» показує і ховає пароль', () => {
    cy.get('#password').should('have.attr', 'type', 'password');
    cy.get('button[aria-label="Показати пароль"]').click();
    cy.get('#password').should('have.attr', 'type', 'text');
    cy.get('#confirm').should('have.attr', 'type', 'text');
    cy.get('button[aria-label="Сховати пароль"]').click();
    cy.get('#password').should('have.attr', 'type', 'password');
  });

  it('успішна реєстрація веде в кабінет і змінює шапку', () => {
    fillRegister(USER);
    submitRegister();
    cy.location('pathname').should('eq', '/cabinet');
    cy.contains('h1', 'ОСОБИСТИЙ КАБІНЕТ').should('be.visible');
    cy.contains('Вітаємо, Тарас.').should('be.visible');
    cy.contains('a', 'Увійти').should('not.exist');
    cy.get(`a[aria-label="Особистий кабінет: ${USER.name}"]`).should('be.visible');
  });

  it('пароль не зберігається у відкритому вигляді', () => {
    fillRegister(USER);
    submitRegister();
    cy.location('pathname').should('eq', '/cabinet');
    cy.window().then((win) => {
      const raw = win.localStorage.getItem('mg_users');
      expect(raw).to.be.a('string');
      expect(raw).to.not.contain(USER.password);
      expect(JSON.parse(raw)[0]).to.have.property('hash');
    });
  });

  it('повторна реєстрація з тим самим email показує помилку', () => {
    fillRegister(USER);
    submitRegister();
    cy.location('pathname').should('eq', '/cabinet');
    logout();
    cy.visit('/register');
    fillRegister({ ...USER, email: USER.email.toUpperCase() });
    submitRegister();
    cy.contains('Акаунт з таким email уже існує').should('be.visible');
  });

  it('посилання «Увійти» веде на сторінку входу', () => {
    cy.contains('p', 'Вже є акаунт?').contains('a', 'Увійти').click();
    cy.location('pathname').should('eq', '/login');
  });
});

describe('Вхід і вихід', () => {
  beforeEach(() => {
    // створюємо акаунт і виходимо — далі перевіряємо саме логін
    cy.visit('/register');
    fillRegister(USER);
    submitRegister();
    cy.location('pathname').should('eq', '/cabinet');
    logout();
    // RequireAuth після виходу перенаправляє з /cabinet на /login
    cy.location('pathname').should('eq', '/login');
  });

  it('порожня форма показує помилку', () => {
    cy.contains('button', 'Увійти').click();
    cy.get('[role="alert"]').should('contain.text', 'Введіть email і пароль');
  });

  it('невірний пароль не пускає в акаунт', () => {
    cy.get('#email').type(USER.email);
    cy.get('#password').type('wrong-password');
    cy.contains('button', 'Увійти').click();
    cy.get('[role="alert"]').should('contain.text', 'Невірний email або пароль');
    cy.location('pathname').should('eq', '/login');
  });

  it('невідомий email не пускає в акаунт', () => {
    cy.get('#email').type('nobody@example.com');
    cy.get('#password').type(USER.password);
    cy.contains('button', 'Увійти').click();
    cy.get('[role="alert"]').should('contain.text', 'Невірний email або пароль');
  });

  it('правильні дані ведуть у кабінет (email нечутливий до регістру)', () => {
    cy.get('#email').type(`  ${USER.email.toUpperCase()}  `);
    cy.get('#password').type(USER.password);
    cy.contains('button', 'Увійти').click();
    cy.location('pathname').should('eq', '/cabinet');
    cy.contains('Вітаємо, Тарас.').should('be.visible');
  });

  it('сесія переживає перезавантаження', () => {
    cy.get('#email').type(USER.email);
    cy.get('#password').type(USER.password);
    cy.contains('button', 'Увійти').click();
    cy.location('pathname').should('eq', '/cabinet');
    cy.reload();
    cy.contains('h1', 'ОСОБИСТИЙ КАБІНЕТ').should('be.visible');
  });

  it('без «Запамʼятати мене» сесія живе лише у sessionStorage', () => {
    cy.get('#email').type(USER.email);
    cy.get('#password').type(USER.password);
    cy.get('input[name="remember"]').uncheck();
    cy.contains('button', 'Увійти').click();
    cy.location('pathname').should('eq', '/cabinet');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('mg_session')).to.equal(null);
      expect(win.sessionStorage.getItem('mg_session')).to.be.a('string');
    });
  });

  it('вихід завершує сесію і закриває кабінет', () => {
    cy.get('#email').type(USER.email);
    cy.get('#password').type(USER.password);
    cy.contains('button', 'Увійти').click();
    cy.contains('button', 'Вийти з акаунта').click();
    cy.location('pathname').should('eq', '/login');
    cy.contains('a', 'Увійти').should('be.visible');
    cy.visit('/cabinet');
    cy.location('pathname').should('eq', '/login');
  });

  it('залогінений користувач, відкривши /login, потрапляє в кабінет', () => {
    cy.get('#email').type(USER.email);
    cy.get('#password').type(USER.password);
    cy.contains('button', 'Увійти').click();
    cy.location('pathname').should('eq', '/cabinet');
    cy.visit('/login');
    cy.location('pathname').should('eq', '/cabinet');
  });
});

describe('Захищені сторінки', () => {
  ['/cabinet', '/cabinet/orders', '/cabinet/favorites', '/requisites'].forEach((path) => {
    it(`${path} перенаправляє гостя на /login`, () => {
      cy.visit(path);
      cy.location('pathname').should('eq', '/login');
      cy.contains('Увійдіть, щоб продовжити.').should('be.visible');
    });
  });

  it('після входу користувач повертається на запитану сторінку', () => {
    cy.visit('/register');
    fillRegister(USER);
    submitRegister();
    cy.location('pathname').should('eq', '/cabinet');
    logout();

    cy.visit('/cabinet/orders');
    cy.location('pathname').should('eq', '/login');
    cy.get('#email').type(USER.email);
    cy.get('#password').type(USER.password);
    cy.contains('button', 'Увійти').click();
    cy.location('pathname').should('eq', '/cabinet/orders');
    cy.contains('Історія порожня').should('be.visible');
  });
});
