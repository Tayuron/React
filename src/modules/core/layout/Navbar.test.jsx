import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Navbar } from './Navbar';
import { useCart } from '../../cart/CartContext';
import { renderWithProviders, seedUser, location } from '../../../test/utils';

function AddOne() {
  const { add } = useCart();
  return <button onClick={() => add({ id: 'x', name: 'X', price: 1 })}>add</button>;
}

describe('<Navbar />', () => {
  it('показує логотип і чотири основні посилання', () => {
    renderWithProviders(<Navbar />);
    expect(screen.getByRole('img', { name: 'МАГАЗИК' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Головна навігація' });
    ['Готові збірки', 'Конфігуратор', 'Комплектуючі', 'Периферія'].forEach((label) =>
      expect(nav).toHaveTextContent(label),
    );
    expect(screen.getByRole('link', { name: 'Пошук товарів' })).toHaveAttribute('href', '/catalog');
  });

  it('гість бачить кнопку «Увійти»', () => {
    renderWithProviders(<Navbar />);
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('link', { name: /Особистий кабінет/ })).not.toBeInTheDocument();
  });

  it('авторизований бачить посилання в кабінет з іменем', () => {
    seedUser();
    renderWithProviders(<Navbar />);
    const link = screen.getByRole('link', { name: 'Особистий кабінет: Іван Петренко' });
    expect(link).toHaveAttribute('href', '/cabinet');
    expect(screen.queryByRole('link', { name: 'Увійти' })).not.toBeInTheDocument();
  });

  it('лічильник кошика оновлюється', async () => {
    renderWithProviders(
      <>
        <Navbar />
        <AddOne />
      </>,
    );
    const cart = screen.getByRole('link', { name: 'Кошик' });
    expect(cart).toHaveTextContent('0');
    await userEvent.click(screen.getByText('add'));
    expect(cart).toHaveTextContent('1');
  });

  it('підсвічує активний розділ і працює навігація', async () => {
    renderWithProviders(<Navbar />, { route: '/catalog' });
    const catalog = screen.getByRole('link', { name: 'Готові збірки' });
    expect(catalog.className).toContain('active');
    const peripherals = screen.getByRole('link', { name: 'Периферія' });
    expect(peripherals.className).not.toContain('active');

    await userEvent.click(peripherals);
    expect(location(screen)).toHaveTextContent('/peripherals');
    expect(peripherals.className).toContain('active');
  });
});
