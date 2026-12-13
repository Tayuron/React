import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { AccountProvider, useAccount, isDeliveryComplete } from './AccountContext';
import { seedUser, seedAccount, TEST_USER, COMPLETE_DELIVERY } from '../../test/utils';

const wrapper = ({ children }) => (
  <AuthProvider>
    <AccountProvider>{children}</AccountProvider>
  </AuthProvider>
);
const setup = () => renderHook(() => ({ acc: useAccount(), auth: useAuth() }), { wrapper });
const key = `mg_account_${TEST_USER.id}`;
const product = { id: 'p1', name: 'Товар', price: 100 };

afterEach(() => vi.useRealTimers());

describe('isDeliveryComplete', () => {
  it('true, коли заповнені name, phone, city і address', () => {
    expect(isDeliveryComplete(COMPLETE_DELIVERY)).toBe(true);
  });
  it('false, якщо чогось бракує або там самі пробіли', () => {
    expect(isDeliveryComplete({ ...COMPLETE_DELIVERY, city: '' })).toBe(false);
    expect(isDeliveryComplete({ ...COMPLETE_DELIVERY, address: '   ' })).toBe(false);
    expect(isDeliveryComplete({})).toBe(false);
  });
});

describe('useAccount', () => {
  it('кидає помилку поза AccountProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAccount())).toThrow(/AccountProvider/);
  });

  it('для гостя повертає порожні дані й нічого не зберігає', () => {
    const { result } = setup();
    expect(result.current.acc.orders).toEqual([]);
    expect(result.current.acc.favorites).toEqual([]);
    expect(result.current.acc.delivery).toMatchObject({ name: '', carrier: 'Нова пошта' });
    expect(localStorage.length).toBe(0);
  });

  it('підвантажує збережені дані акаунта і доповнює відсутні поля доставки', () => {
    seedUser();
    seedAccount({ favorites: [product], delivery: { city: 'Львів' } });
    const { result } = setup();
    expect(result.current.acc.favorites).toEqual([product]);
    expect(result.current.acc.orders).toEqual([]);
    expect(result.current.acc.delivery).toEqual({
      name: '',
      phone: '',
      carrier: 'Нова пошта',
      city: 'Львів',
      address: '',
    });
  });

  it('ігнорує пошкоджені збережені дані', () => {
    seedUser();
    localStorage.setItem(key, '{oops');
    const { result } = setup();
    expect(result.current.acc.orders).toEqual([]);
  });

  it('toggleFavorite додає на початок, isFavorite відповідає, повторний виклик прибирає', () => {
    seedUser();
    const { result } = setup();
    act(() => result.current.acc.toggleFavorite(product));
    act(() => result.current.acc.toggleFavorite({ id: 'p2', name: 'Інший', price: 5 }));
    expect(result.current.acc.favorites.map((f) => f.id)).toEqual(['p2', 'p1']);
    expect(result.current.acc.isFavorite('p1')).toBe(true);
    act(() => result.current.acc.toggleFavorite(product));
    expect(result.current.acc.isFavorite('p1')).toBe(false);
    expect(result.current.acc.favorites.map((f) => f.id)).toEqual(['p2']);
  });

  it('saveDelivery зберігає доставку й пише в localStorage', () => {
    seedUser();
    const { result } = setup();
    act(() => result.current.acc.saveDelivery(COMPLETE_DELIVERY));
    expect(result.current.acc.delivery).toEqual(COMPLETE_DELIVERY);
    expect(JSON.parse(localStorage.getItem(key)).delivery).toEqual(COMPLETE_DELIVERY);
  });

  it('placeOrder створює замовлення з доставкою і ставить його першим', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-02T03:04:05.000Z'));
    seedUser();
    seedAccount({ delivery: COMPLETE_DELIVERY });
    const { result } = setup();
    const items = [{ id: 'a', name: 'A', price: 10, qty: 2 }];

    let first;
    act(() => {
      first = result.current.acc.placeOrder({ items, total: 20 });
    });
    expect(first.id).toMatch(/^MG-\d{6}$/);
    expect(first).toMatchObject({
      status: 'Очікує підтвердження оплати',
      total: 20,
      items,
      delivery: COMPLETE_DELIVERY,
      createdAt: '2026-01-02T03:04:05.000Z',
    });

    vi.setSystemTime(new Date('2026-01-03T00:00:00.000Z'));
    act(() => {
      result.current.acc.placeOrder({ items, total: 30 });
    });
    expect(result.current.acc.orders.map((o) => o.total)).toEqual([30, 20]);
    expect(JSON.parse(localStorage.getItem(key)).orders).toHaveLength(2);
  });

  it('при зміні акаунта підвантажує дані нового і не змішує з попереднім', async () => {
    seedUser();
    seedAccount({ favorites: [product] });
    const { result } = setup();
    expect(result.current.acc.favorites).toHaveLength(1);

    act(() => result.current.auth.logout());
    expect(result.current.acc.favorites).toEqual([]);

    await act(async () => {
      await result.current.auth.register({ name: 'Нова', email: 'n@n.com', password: '12345678' });
    });
    expect(result.current.acc.favorites).toEqual([]);
    // дані першого акаунта лишилися недоторканими
    expect(JSON.parse(localStorage.getItem(key)).favorites).toHaveLength(1);
  });

  it('не падає, коли запис у сховище неможливий', () => {
    seedUser();
    const { result } = setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    act(() => result.current.acc.toggleFavorite(product));
    expect(result.current.acc.isFavorite('p1')).toBe(true);
  });
});
