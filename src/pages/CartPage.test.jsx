import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartPage } from './CartPage';
import {
  renderWithProviders,
  seedCart,
  seedUser,
  TEST_USER,
  CART_ITEMS,
  priceText,
  location,
} from '../test/utils';

describe('<CartPage />', () => {
  it('порожній кошик: повідомлення і посилання на каталог', () => {
    renderWithProviders(<CartPage />);
    expect(screen.getByRole('heading', { name: 'Кошик порожній' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'До каталогу' })).toHaveAttribute('href', '/catalog');
    expect(screen.queryByText('Очистити кошик')).not.toBeInTheDocument();
  });

  it('показує позиції, кількість, суми по рядках і загальну суму', () => {
    seedCart();
    renderWithProviders(<CartPage />);
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Процесор')).toBeInTheDocument();
    expect(within(rows[0]).getByText(priceText(2000))).toBeInTheDocument();
    expect(within(rows[1]).getByText(priceText(500))).toBeInTheDocument();

    const summary = screen.getByRole('complementary');
    expect(within(summary).getByText('3')).toBeInTheDocument(); // товарів
    expect(within(summary).getByText(priceText(2500))).toBeInTheDocument();
  });

  it('кнопки «+» і «−» змінюють кількість та суму', async () => {
    seedCart();
    renderWithProviders(<CartPage />);
    const row = screen.getAllByRole('listitem')[1]; // Кулер ×1
    await userEvent.click(within(row).getByRole('button', { name: 'Більше' }));
    expect(within(row).getByText('2')).toBeInTheDocument();
    expect(within(row).getByText(priceText(1000))).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: 'Менше' }));
    expect(within(row).getByText('1')).toBeInTheDocument();
  });

  it('зменшення до нуля прибирає позицію', async () => {
    seedCart();
    renderWithProviders(<CartPage />);
    const row = screen.getAllByRole('listitem')[1];
    await userEvent.click(within(row).getByRole('button', { name: 'Менше' }));
    expect(screen.queryByText('Кулер')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('«×» видаляє позицію, а видалення останньої показує порожній кошик', async () => {
    seedCart([CART_ITEMS[0]]);
    renderWithProviders(<CartPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Видалити Процесор' }));
    expect(screen.getByRole('heading', { name: 'Кошик порожній' })).toBeInTheDocument();
  });

  it('«Очистити кошик» видаляє все', async () => {
    seedCart();
    renderWithProviders(<CartPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Очистити кошик' }));
    expect(screen.getByRole('heading', { name: 'Кошик порожній' })).toBeInTheDocument();
  });

  it('гість: оформлення веде на логін з поверненням на реквізити, показано підказку', async () => {
    seedCart();
    renderWithProviders(<CartPage />);
    expect(screen.getByText(/Щоб оформити замовлення/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Оформити замовлення' }));
    expect(location(screen)).toHaveTextContent('/login');
    expect(JSON.parse(location(screen).dataset.state)).toEqual({ from: '/requisites' });
  });

  it('підказка «увійдіть» теж веде на логін', async () => {
    seedCart();
    renderWithProviders(<CartPage />);
    await userEvent.click(screen.getByRole('link', { name: 'увійдіть' }));
    expect(location(screen)).toHaveTextContent('/login');
  });

  it('авторизований: оформлення веде на /requisites без підказки', async () => {
    seedUser();
    seedCart(CART_ITEMS, TEST_USER.id);
    renderWithProviders(<CartPage />);
    expect(screen.queryByText(/Щоб оформити замовлення/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Оформити замовлення' }));
    expect(location(screen)).toHaveTextContent('/requisites');
  });
});
