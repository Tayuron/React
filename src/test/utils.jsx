import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { AuthProvider } from '../modules/auth/AuthContext';
import { CartProvider, useCart } from '../modules/cart/CartContext';
import { AccountProvider } from '../modules/account/AccountContext';

// Показує поточний маршрут, щоб у тестах перевіряти навігацію
export function LocationDisplay() {
  const { pathname, search, state } = useLocation();
  return (
    <div data-testid="location" data-state={JSON.stringify(state ?? null)}>
      {pathname + search}
    </div>
  );
}

export const TEST_USER = {
  id: 'abcdef123456',
  name: 'Іван Петренко',
  email: 'ivan@example.com',
  salt: 'salt',
  hash: 'hash',
  createdAt: '2025-03-15T10:00:00.000Z',
};

// Записує акаунт і сесію в localStorage до рендеру
export function seedUser(user = TEST_USER) {
  localStorage.setItem('mg_users', JSON.stringify([user]));
  localStorage.setItem('mg_session', user.id);
  return user;
}

export function seedAccount(data, uid = TEST_USER.id) {
  localStorage.setItem(`mg_account_${uid}`, JSON.stringify(data));
}

export const COMPLETE_DELIVERY = {
  name: 'Іван Петренко',
  phone: '+38 099 123 45 67',
  carrier: 'Укрпошта',
  city: 'Київ',
  address: 'Відділення № 5',
};

export function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>
          <AccountProvider>
            {ui}
            <LocationDisplay />
          </AccountProvider>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

export const location = (screen) => screen.getByTestId('location');

// toLocaleString('uk-UA') ставить нерозривний пробіл, а Testing Library нормалізує пробіли в тексті DOM
export const priceText = (n) => (n.toLocaleString('uk-UA') + ' грн').replace(/\s/g, ' ');

// Реальний акаунт з коректним хешем — щоб працював вхід через useAuth().login
export async function seedRealAccount({
  id = 'real-account-1',
  name = 'Олена Коваль',
  email = 'olena@mail.com',
  password = 'secret123',
} = {}) {
  const salt = 'test-salt';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + password));
  const hash = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const account = { id, name, email, salt, hash, createdAt: '2025-03-15T10:00:00.000Z' };
  localStorage.setItem('mg_users', JSON.stringify([account]));
  return account;
}

export const CART_ITEMS = [
  { id: 'a', name: 'Процесор', price: 1000, qty: 2, kind: 'cpu' },
  { id: 'b', name: 'Кулер', price: 500, qty: 1, kind: 'cooler' },
];

export function seedCart(items = CART_ITEMS, uid = null) {
  localStorage.setItem(`mg_cart_${uid ?? 'guest'}`, JSON.stringify(items));
}

// Показує вміст кошика, щоб у тестах не лазити в контекст
export function CartProbe() {
  const { items, count, total } = useCart();
  return (
    <div data-testid="cart" data-count={count} data-total={total}>
      {items.map((i) => (
        <span key={i.id} data-id={i.id} data-qty={i.qty}>
          {i.name}
        </span>
      ))}
    </div>
  );
}
