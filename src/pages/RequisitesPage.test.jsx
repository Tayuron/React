import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequisitesPage } from './RequisitesPage';
import { crypto as wallets } from '../data/parts';
import {
  renderWithProviders,
  seedUser,
  seedCart,
  seedAccount,
  TEST_USER,
  COMPLETE_DELIVERY,
  priceText,
  location,
} from '../test/utils';

const stubClipboard = (writeText) =>
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

function prepare({ delivery = COMPLETE_DELIVERY, cart = true } = {}) {
  seedUser();
  if (cart) seedCart(undefined, TEST_USER.id);
  if (delivery) seedAccount({ delivery });
}

describe('<RequisitesPage />', () => {
  it('порожній кошик: «Нічого оплачувати» і посилання на каталог', () => {
    prepare({ cart: false });
    renderWithProviders(<RequisitesPage />);
    expect(screen.getByRole('heading', { name: 'Нічого оплачувати' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'До каталогу' })).toHaveAttribute('href', '/catalog');
    expect(screen.queryByText('Оплата')).not.toBeInTheDocument();
  });

  it('показує суму до сплати та реквізити всіх мереж', () => {
    prepare();
    renderWithProviders(<RequisitesPage />);
    expect(screen.getByRole('heading', { name: 'Оплата' })).toBeInTheDocument();
    expect(screen.getByText(priceText(2500))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Змінити замовлення' })).toHaveAttribute(
      'href',
      '/cart',
    );
    wallets.forEach((w) => {
      expect(screen.getByText(`USDT · ${w.net}`)).toBeInTheDocument();
      expect(screen.getByText(w.addr)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Повідомити в Telegram' })).toHaveAttribute(
      'href',
      'https://t.me/tayuron',
    );
  });

  it('повна доставка: показує адресу, посилання «Змінити» і активну кнопку', () => {
    prepare();
    renderWithProviders(<RequisitesPage />);
    expect(screen.getByText(/Укрпошта · Київ, Відділення № 5/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Змінити' })).toHaveAttribute('href', '/cabinet');
    expect(screen.getByRole('button', { name: /Я оплатив/ })).toBeEnabled();
  });

  it('без даних доставки: попередження, кнопка заблокована', () => {
    prepare({ delivery: null });
    renderWithProviders(<RequisitesPage />);
    expect(screen.getByText(/Спершу вкажіть дані доставки/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'кабінеті' })).toHaveAttribute('href', '/cabinet');
    expect(screen.queryByRole('link', { name: 'Змінити' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Я оплатив/ })).toBeDisabled();
  });

  it('підтвердження створює замовлення, очищає кошик і веде в кабінет', async () => {
    prepare();
    renderWithProviders(<RequisitesPage />);
    await userEvent.click(screen.getByRole('button', { name: /Я оплатив/ }));

    expect(location(screen)).toHaveTextContent('/cabinet');
    const { orders } = JSON.parse(localStorage.getItem(`mg_account_${TEST_USER.id}`));
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ total: 2500, delivery: COMPLETE_DELIVERY });
    expect(orders[0].items).toHaveLength(2);
    expect(JSON.parse(localStorage.getItem(`mg_cart_${TEST_USER.id}`))).toEqual([]);
  });

  it('«Копіювати» кладе адресу в буфер, показує «Скопійовано» і через 2 с повертає підпис', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue();
    stubClipboard(writeText);
    prepare();
    renderWithProviders(<RequisitesPage />);

    const buttons = screen.getAllByRole('button', { name: 'Копіювати' });
    await act(async () => {
      fireEvent.click(buttons[1]);
    });
    expect(writeText).toHaveBeenCalledWith(wallets[1].addr);
    expect(screen.getAllByRole('button', { name: 'Скопійовано' })).toHaveLength(1);

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getAllByRole('button', { name: 'Копіювати' })).toHaveLength(wallets.length);
  });

  it('копіювання іншої адреси не скидає позначку новішої', async () => {
    vi.useFakeTimers();
    stubClipboard(vi.fn().mockResolvedValue());
    prepare();
    renderWithProviders(<RequisitesPage />);

    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Копіювати' })[0]);
    });
    act(() => vi.advanceTimersByTime(1000));
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Копіювати' })[0]); // тепер це 2-га адреса
    });
    act(() => vi.advanceTimersByTime(1000)); // спливає таймер першої адреси
    expect(screen.getAllByRole('button', { name: 'Скопійовано' })).toHaveLength(1);
  });

  it('якщо буфер обміну недоступний — позначка не з’являється', async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error('denied')));
    prepare();
    renderWithProviders(<RequisitesPage />);
    await userEvent.click(screen.getAllByRole('button', { name: 'Копіювати' })[0]);
    expect(screen.queryByRole('button', { name: 'Скопійовано' })).not.toBeInTheDocument();
  });
});
