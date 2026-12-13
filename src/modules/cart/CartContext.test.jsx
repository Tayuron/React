import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider } from '../auth/AuthContext';
import { CartProvider, useCart } from './CartContext';
import { useAuth } from '../auth/AuthContext';
import { seedUser, TEST_USER } from '../../test/utils';

const wrapper = ({ children }) => (
  <AuthProvider>
    <CartProvider>{children}</CartProvider>
  </AuthProvider>
);
const setup = () => renderHook(() => ({ cart: useCart(), auth: useAuth() }), { wrapper });
const pc = { id: 'pc1', name: 'PC', price: 1000, image: '/pc.png', kind: 'pc' };
const part = { id: 'p1', name: 'Part', price: 250, extra: 'ignored' };

describe('useCart', () => {
  it('кидає помилку поза CartProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useCart())).toThrow(/CartProvider/);
  });

  it('спочатку кошик порожній', () => {
    const { result } = setup();
    expect(result.current.cart).toMatchObject({ items: [], count: 0, total: 0 });
  });

  it('add додає товар з qty=1 і не зберігає зайвих полів', () => {
    const { result } = setup();
    act(() => result.current.cart.add(part));
    expect(result.current.cart.items).toEqual([
      { id: 'p1', name: 'Part', price: 250, image: undefined, kind: undefined, qty: 1 },
    ]);
  });

  it('повторний add збільшує кількість, count і total рахуються', () => {
    const { result } = setup();
    act(() => result.current.cart.add(pc));
    act(() => result.current.cart.add(pc));
    act(() => result.current.cart.add(part));
    expect(result.current.cart.items.find((i) => i.id === 'pc1').qty).toBe(2);
    expect(result.current.cart.count).toBe(3);
    expect(result.current.cart.total).toBe(2250);
  });

  it('setQty змінює кількість, а при qty <= 0 видаляє товар', () => {
    const { result } = setup();
    act(() => result.current.cart.add(pc));
    act(() => result.current.cart.add(part));
    act(() => result.current.cart.setQty('pc1', 5));
    expect(result.current.cart.items.find((i) => i.id === 'pc1').qty).toBe(5);
    expect(result.current.cart.items.find((i) => i.id === 'p1').qty).toBe(1);
    act(() => result.current.cart.setQty('pc1', 0));
    expect(result.current.cart.items.map((i) => i.id)).toEqual(['p1']);
  });

  it('remove прибирає товар, clear очищає кошик', () => {
    const { result } = setup();
    act(() => result.current.cart.add(pc));
    act(() => result.current.cart.add(part));
    act(() => result.current.cart.remove('pc1'));
    expect(result.current.cart.items.map((i) => i.id)).toEqual(['p1']);
    act(() => result.current.cart.clear());
    expect(result.current.cart.items).toEqual([]);
  });

  it('гостьовий кошик зберігається в localStorage', () => {
    const { result } = setup();
    act(() => result.current.cart.add(pc));
    expect(JSON.parse(localStorage.getItem('mg_cart_guest'))).toHaveLength(1);
  });

  it('відновлює збережений кошик після перезавантаження', () => {
    localStorage.setItem('mg_cart_guest', JSON.stringify([{ ...pc, qty: 3 }]));
    const { result } = setup();
    expect(result.current.cart.count).toBe(3);
  });

  it('ігнорує пошкоджений кошик у сховищі', () => {
    localStorage.setItem('mg_cart_guest', 'not json');
    const { result } = setup();
    expect(result.current.cart.items).toEqual([]);
  });

  it('кошик авторизованого користувача окремий від гостьового', () => {
    seedUser();
    localStorage.setItem(`mg_cart_${TEST_USER.id}`, JSON.stringify([{ ...part, qty: 2 }]));
    const { result } = setup();
    expect(result.current.cart.items).toEqual([expect.objectContaining({ id: 'p1', qty: 2 })]);
  });

  it('після входу гостьовий кошик зливається з кошиком акаунта', async () => {
    seedUser({ ...TEST_USER, hash: 'x' });
    // акаунт вже має «p1» ×2 у власному кошику
    localStorage.setItem(`mg_cart_${TEST_USER.id}`, JSON.stringify([{ ...part, qty: 2 }]));
    localStorage.removeItem('mg_session');
    const { result } = setup();
    act(() => result.current.cart.add(part));
    act(() => result.current.cart.add(pc));
    expect(JSON.parse(localStorage.getItem('mg_cart_guest'))).toHaveLength(2);

    // імітуємо вхід: реєструємо нового користувача (стартує сесія)
    await act(async () => {
      await result.current.auth.register({ name: 'Нова', email: 'n@n.com', password: '12345678' });
    });
    expect(result.current.cart.count).toBe(2);
    expect(result.current.cart.items.map((i) => i.id).sort()).toEqual(['p1', 'pc1']);
    // гостьовий кошик прибрано
    expect(localStorage.getItem('mg_cart_guest')).toBeNull();
  });

  it('після виходу кошик акаунта не потрапляє в гостьовий', async () => {
    seedUser();
    const { result } = setup();
    act(() => result.current.cart.add(pc));
    act(() => result.current.auth.logout());
    expect(result.current.cart.items).toEqual([]);
  });

  it('не падає, коли localStorage недоступний для запису', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const { result } = setup();
    act(() => result.current.cart.add(pc));
    expect(result.current.cart.count).toBe(1);
  });
});
