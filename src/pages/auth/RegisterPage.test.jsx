import { describe, it, expect } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegisterPage } from './RegisterPage';
import { renderWithProviders, seedRealAccount, seedUser, location } from '../../test/utils';

const type = (label, value) => userEvent.type(screen.getByLabelText(label), value);
async function fillValid(over = {}) {
  const v = {
    name: 'Марія',
    email: 'maria@mail.com',
    password: 'password1',
    confirm: 'password1',
    ...over,
  };
  await type('Імʼя', v.name);
  await type('Email', v.email);
  await type('Пароль', v.password);
  await type('Підтвердіть пароль', v.confirm);
  await userEvent.click(screen.getByLabelText(/Погоджуюся/));
}
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Зареєструватися' }));
const open = (route = '/register') => renderWithProviders(<RegisterPage />, { route });

describe('<RegisterPage />', () => {
  it('показує форму та посилання на вхід', () => {
    open();
    expect(screen.getByRole('heading', { name: 'Створення акаунта' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login');
  });

  it('порожня форма: помилки імені, email, пароля та згоди', async () => {
    open();
    await submit();
    expect(screen.getByText('Введіть імʼя (мінімум 2 символи)')).toBeInTheDocument();
    expect(screen.getByText('Введіть коректний email')).toBeInTheDocument();
    expect(screen.getByText('Пароль має містити щонайменше 8 символів')).toBeInTheDocument();
    expect(screen.getByText('Потрібна згода з умовами')).toBeInTheDocument();
    expect(location(screen)).toHaveTextContent('/register');
  });

  it.each(['plainaddress', 'a@b', '@b.com', 'a b@c.com'])(
    'некоректний email «%s»',
    async (email) => {
      open();
      await fillValid({ email });
      await submit();
      expect(screen.getByText('Введіть коректний email')).toBeInTheDocument();
    },
  );

  it('короткий пароль — помилка', async () => {
    open();
    await fillValid({ password: '1234567', confirm: '1234567' });
    await submit();
    expect(screen.getByText('Пароль має містити щонайменше 8 символів')).toBeInTheDocument();
  });

  it('паролі не збігаються — помилка підтвердження', async () => {
    open();
    await fillValid({ confirm: 'different1' });
    await submit();
    expect(screen.getByText('Паролі не збігаються')).toBeInTheDocument();
  });

  it('без згоди з умовами — помилка', async () => {
    open();
    await type('Імʼя', 'Марія');
    await type('Email', 'maria@mail.com');
    await type('Пароль', 'password1');
    await type('Підтвердіть пароль', 'password1');
    await submit();
    expect(screen.getByRole('alert')).toHaveTextContent('Потрібна згода з умовами');
  });

  it('успішна реєстрація створює акаунт і відкриває кабінет', async () => {
    open();
    await fillValid();
    await submit();
    await waitFor(() => expect(location(screen)).toHaveTextContent('/cabinet'));
    const [acc] = JSON.parse(localStorage.getItem('mg_users'));
    expect(acc).toMatchObject({ name: 'Марія', email: 'maria@mail.com' });
  });

  it('після реєстрації повертає на сторінку, з якої прийшли', async () => {
    open({ pathname: '/register', state: { from: '/requisites' } });
    await fillValid();
    await submit();
    await waitFor(() => expect(location(screen)).toHaveTextContent('/requisites'));
  });

  it('email, що вже зареєстрований, показує помилку біля поля email', async () => {
    await seedRealAccount({ email: 'maria@mail.com' });
    open();
    await fillValid();
    await submit();
    expect(await screen.findByText('Акаунт з таким email уже існує')).toBeInTheDocument();
    expect(location(screen)).toHaveTextContent('/register');
    expect(screen.getByRole('button', { name: 'Зареєструватися' })).toBeEnabled();
  });

  it('під час створення кнопка показує «Створюємо…»', async () => {
    open();
    await fillValid();
    fireEvent.submit(screen.getByRole('button', { name: 'Зареєструватися' }).closest('form'));
    expect(screen.getByRole('button', { name: 'Створюємо…' })).toBeDisabled();
    await waitFor(() => expect(location(screen)).toHaveTextContent('/cabinet'));
  });

  it('«око» перемикає видимість обох полів пароля', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Показати пароль' }));
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Підтвердіть пароль')).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Сховати пароль' }));
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('type', 'password');
  });

  it('вже авторизованого перенаправляє геть', () => {
    seedUser();
    open();
    expect(screen.queryByRole('heading', { name: 'Створення акаунта' })).not.toBeInTheDocument();
    expect(location(screen)).toHaveTextContent('/cabinet');
  });
});
