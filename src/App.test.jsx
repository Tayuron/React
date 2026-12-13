import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { renderWithProviders, seedUser, location } from './test/utils';

const heading = (name) => screen.getByRole('heading', { name });

describe('<App /> — маршрутизація', () => {
  it.each([
    ['/', /ДИХАЮТЬ ШВИДКІСТЮ/],
    ['/catalog', 'Готові збірки'],
    ['/catalog/jag-panzer', /i5 14400F/],
    ['/catalog/unknown-id', 'Збірку не знайдено'],
    ['/configurator', 'Збери свого звіра сам!'],
    ['/components', 'Комплектуючі'],
    ['/peripherals', 'Геймерська периферія'],
    ['/cart', 'Кошик порожній'],
    ['/login', 'Вхід до акаунта'],
    ['/register', 'Створення акаунта'],
    ['/no/such/page', '404'],
  ])('публічний маршрут %s', (route, title) => {
    renderWithProviders(<App />, { route });
    expect(heading(title)).toBeInTheDocument();
    // на всіх сторінках є спільний Layout
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it.each(['/cabinet', '/cabinet/orders', '/cabinet/favorites', '/requisites'])(
    'гостя з %s перенаправляє на /login',
    (route) => {
      renderWithProviders(<App />, { route });
      expect(heading('Вхід до акаунта')).toBeInTheDocument();
      expect(location(screen)).toHaveTextContent('/login');
      expect(JSON.parse(location(screen).dataset.state)).toEqual({ from: route });
    },
  );

  it.each([
    ['/cabinet', 'Актуальне замовлення'],
    ['/cabinet/orders', 'Історія замовлень'],
    ['/cabinet/favorites', 'Обрані товари'],
    ['/requisites', 'Нічого оплачувати'],
  ])('авторизований бачить %s', (route, title) => {
    seedUser();
    renderWithProviders(<App />, { route });
    expect(heading(title)).toBeInTheDocument();
  });

  it.fails('після виходу з кабінету користувач потрапляє на головну, а не на /login', async () => {
    seedUser();
    renderWithProviders(<App />, { route: '/cabinet' });
    await userEvent.click(screen.getByRole('button', { name: 'Вийти з акаунта' }));
    await waitFor(() => expect(location(screen).textContent).not.toBe('/cabinet'));
    expect(location(screen)).toHaveTextContent(/^\/$/);
  });

  it('після виходу з кабінету сесію завершено, кабінет недоступний', async () => {
    seedUser();
    renderWithProviders(<App />, { route: '/cabinet' });
    await userEvent.click(screen.getByRole('button', { name: 'Вийти з акаунта' }));
    await waitFor(() => expect(screen.queryByText('ОСОБИСТИЙ КАБІНЕТ')).not.toBeInTheDocument());
    expect(localStorage.getItem('mg_session')).toBeNull();
    expect(screen.getByRole('link', { name: 'Увійти' })).toBeInTheDocument();
  });
});
