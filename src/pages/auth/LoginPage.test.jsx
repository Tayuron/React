import { describe, it, expect } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';
import { renderWithProviders, seedRealAccount, seedUser, location } from '../../test/utils';

const fill = async (email, password) => {
  if (email) await userEvent.type(screen.getByLabelText('Email'), email);
  if (password) await userEvent.type(screen.getByLabelText('Пароль'), password);
};
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Увійти' }));

describe('<LoginPage />', () => {
  it('показує форму і посилання на реєстрацію', () => {
    renderWithProviders(<LoginPage />, { route: '/login' });
    expect(screen.getByRole('heading', { name: 'Вхід до акаунта' })).toBeInTheDocument();
    expect(screen.getByText(/Введіть дані, які використовували/)).toBeInTheDocument();
    expect(screen.getByLabelText('Запамʼятати мене')).toBeChecked();
    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'href',
      '/register',
    );
  });

  it('якщо користувача перенаправили сюди — інший підпис', () => {
    renderWithProviders(<LoginPage />, { route: { pathname: '/login', state: { from: '/cart' } } });
    expect(screen.getByText('Увійдіть, щоб продовжити.')).toBeInTheDocument();
  });

  it('порожня відправка — повідомлення і без звернення до сховища', async () => {
    renderWithProviders(<LoginPage />, { route: '/login' });
    await submit();
    expect(screen.getByRole('alert')).toHaveTextContent('Введіть email і пароль');
  });

  it('неіснуючий акаунт або хибний пароль — помилка від auth', async () => {
    await seedRealAccount();
    renderWithProviders(<LoginPage />, { route: '/login' });
    await fill('olena@mail.com', 'wrong-password');
    await submit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Невірний email або пароль');
    expect(location(screen)).toHaveTextContent('/login');
    expect(screen.getByRole('button', { name: 'Увійти' })).toBeEnabled();
  });

  it('успішний вхід перенаправляє в кабінет', async () => {
    await seedRealAccount();
    renderWithProviders(<LoginPage />, { route: '/login' });
    await fill('olena@mail.com', 'secret123');
    await submit();
    await waitFor(() => expect(location(screen)).toHaveTextContent('/cabinet'));
    expect(localStorage.getItem('mg_session')).toBe('real-account-1');
  });

  it('після входу повертає туди, звідки прийшов користувач', async () => {
    await seedRealAccount();
    renderWithProviders(<LoginPage />, {
      route: { pathname: '/login', state: { from: '/requisites' } },
    });
    await fill('olena@mail.com', 'secret123');
    await submit();
    await waitFor(() => expect(location(screen)).toHaveTextContent('/requisites'));
  });

  it('без «Запамʼятати мене» сесія живе лише в sessionStorage', async () => {
    await seedRealAccount();
    renderWithProviders(<LoginPage />, { route: '/login' });
    await userEvent.click(screen.getByLabelText('Запамʼятати мене'));
    await fill('olena@mail.com', 'secret123');
    await submit();
    await waitFor(() => expect(location(screen)).toHaveTextContent('/cabinet'));
    expect(localStorage.getItem('mg_session')).toBeNull();
    expect(sessionStorage.getItem('mg_session')).toBe('real-account-1');
  });

  it('під час входу кнопка показує «Входимо…» і заблокована', async () => {
    await seedRealAccount();
    renderWithProviders(<LoginPage />, { route: '/login' });
    await fill('olena@mail.com', 'secret123');
    fireEvent.submit(screen.getByRole('button', { name: 'Увійти' }).closest('form'));
    expect(screen.getByRole('button', { name: 'Входимо…' })).toBeDisabled();
    await waitFor(() => expect(location(screen)).toHaveTextContent('/cabinet'));
  });

  it('кнопка-«око» перемикає видимість пароля', async () => {
    renderWithProviders(<LoginPage />, { route: '/login' });
    const pw = screen.getByLabelText('Пароль');
    expect(pw).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Показати пароль' }));
    expect(pw).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Сховати пароль' }));
    expect(pw).toHaveAttribute('type', 'password');
  });

  it('посилання на реєстрацію передає state далі', async () => {
    renderWithProviders(<LoginPage />, { route: { pathname: '/login', state: { from: '/cart' } } });
    await userEvent.click(screen.getByRole('link', { name: 'Зареєструватися' }));
    expect(location(screen)).toHaveTextContent('/register');
    expect(JSON.parse(location(screen).dataset.state)).toEqual({ from: '/cart' });
  });

  it('вже авторизованого перенаправляє геть зі сторінки входу', () => {
    seedUser();
    renderWithProviders(<LoginPage />, { route: '/login' });
    expect(screen.queryByRole('heading', { name: 'Вхід до акаунта' })).not.toBeInTheDocument();
    expect(location(screen)).toHaveTextContent('/cabinet');
  });
});
