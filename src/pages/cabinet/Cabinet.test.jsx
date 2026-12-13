import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';
import { CabinetLayout } from './CabinetLayout';
import { CabinetPage } from './CabinetPage';
import { OrdersPage } from './OrdersPage';
import { FavoritesPage } from './FavoritesPage';
import {
  renderWithProviders,
  seedUser,
  seedAccount,
  COMPLETE_DELIVERY,
  location,
  CartProbe,
  priceText,
} from '../../test/utils';

const order = (id, total = 1000) => ({
  id,
  createdAt: '2026-01-15T12:00:00.000Z',
  status: 'Очікує підтвердження оплати',
  total,
  items: [{ id: 'a', name: 'Процесор', price: total, qty: 1, kind: 'cpu' }],
  delivery: COMPLETE_DELIVERY,
});
const fav = (over = {}) => ({ id: 'f1', name: 'Улюблений ПК', price: 999, kind: 'pc', ...over });

const cabinet = (
  <>
    <Routes>
      <Route path="/cabinet" element={<CabinetLayout />}>
        <Route index element={<CabinetPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="favorites" element={<FavoritesPage />} />
      </Route>
      <Route path="/" element={<p>Головна</p>} />
    </Routes>
    <CartProbe />
  </>
);
const open = (route = '/cabinet') => renderWithProviders(cabinet, { route });

describe('<CabinetLayout />', () => {
  it('вітає користувача, показує ініціали, публічний ID та дату реєстрації', () => {
    seedUser();
    open();
    expect(screen.getByText('Вітаємо, Іван.')).toBeInTheDocument();
    expect(screen.getByText('ІП')).toBeInTheDocument();
    expect(screen.getByText('MG-ABCDEF')).toBeInTheDocument();
    expect(screen.getByText(/У грі з .*2025/)).toBeInTheDocument();
    expect(screen.getByText('Іван Петренко', { selector: 'strong' })).toBeInTheDocument();
  });

  it('меню: три розділи; лічильники лише коли є що рахувати', () => {
    seedUser();
    open();
    const menu = screen.getByRole('list');
    expect(within(menu).getByRole('link', { name: 'Огляд акаунта' })).toHaveAttribute(
      'href',
      '/cabinet',
    );
    expect(within(menu).getByRole('link', { name: 'Історія замовлень' })).toHaveAttribute(
      'href',
      '/cabinet/orders',
    );
    expect(within(menu).getByRole('link', { name: 'Обрані товари' })).toHaveAttribute(
      'href',
      '/cabinet/favorites',
    );
    expect(within(menu).queryByText('1')).not.toBeInTheDocument();
  });

  it('лічильники замовлень та обраного відображаються', () => {
    seedUser();
    seedAccount({ orders: [order('MG-1'), order('MG-2')], favorites: [fav()] });
    open();
    expect(screen.getByRole('link', { name: /Історія замовлень\s*2/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Обрані товари\s*1/ })).toBeInTheDocument();
  });

  it('активний лише поточний розділ (end для «Огляд»)', async () => {
    seedUser();
    open('/cabinet/orders');
    expect(screen.getByRole('link', { name: 'Історія замовлень' }).className).toContain('on');
    expect(screen.getByRole('link', { name: 'Огляд акаунта' }).className).not.toContain('on');
    await userEvent.click(screen.getByRole('link', { name: 'Обрані товари' }));
    expect(location(screen)).toHaveTextContent('/cabinet/favorites');
  });
});

describe('<CabinetPage />', () => {
  it('без замовлень: порожній стан, без посилання «Усі замовлення»', () => {
    seedUser();
    open();
    expect(screen.getByText('Замовлень ще немає')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Усі замовлення/ })).not.toBeInTheDocument();
  });

  it('показує останнє замовлення з етапами', () => {
    seedUser();
    seedAccount({ orders: [order('MG-NEW', 2000)] });
    open();
    expect(screen.getByText(/MG-NEW/)).toBeInTheDocument();
    expect(screen.getByText('Оплата підтверджена')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Усі замовлення/ })).not.toBeInTheDocument();
  });

  it('при кількох замовленнях є посилання на всі й показано лише найновіше', async () => {
    seedUser();
    seedAccount({ orders: [order('MG-NEW'), order('MG-OLD')] });
    open();
    expect(screen.queryByText(/MG-OLD/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Усі замовлення (2)' }));
    expect(location(screen)).toHaveTextContent('/cabinet/orders');
  });

  it('доставка не вказана: підказка, кнопка «Вказати», дані профілю', () => {
    seedUser();
    open();
    expect(screen.getByText(/Адресу доставки ще не вказано/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Вказати' })).toBeInTheDocument();
    expect(screen.getByText('ivan@example.com')).toBeInTheDocument();
  });

  it('доставка вказана: показує адресу, службу, телефон і кнопку «Змінити»', () => {
    seedUser();
    seedAccount({ delivery: COMPLETE_DELIVERY });
    open();
    expect(screen.getByText('Київ, Відділення № 5')).toBeInTheDocument();
    expect(screen.getByText('Укрпошта')).toBeInTheDocument();
    expect(screen.getByText('+38 099 123 45 67')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Змінити' })).toBeInTheDocument();
  });

  it('форма редагування підставляє імʼя користувача, «Скасувати» її закриває', async () => {
    seedUser();
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Вказати' }));
    expect(screen.getByLabelText('Отримувач')).toHaveValue('Іван Петренко');
    expect(screen.queryByRole('button', { name: 'Вказати' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Скасувати' }));
    expect(screen.queryByLabelText('Отримувач')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Вказати' })).toBeInTheDocument();
  });

  it('збереження валідної форми оновлює дані й закриває форму', async () => {
    seedUser();
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Вказати' }));
    await userEvent.type(screen.getByLabelText('Телефон'), '0991234567');
    await userEvent.type(screen.getByLabelText('Місто'), 'Львів');
    await userEvent.type(screen.getByLabelText('Відділення або адреса'), 'Відділення 3');
    await userEvent.click(screen.getByRole('button', { name: 'Зберегти' }));

    expect(screen.queryByLabelText('Отримувач')).not.toBeInTheDocument();
    expect(screen.getByText('Львів, Відділення 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Змінити' })).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem('mg_account_abcdef123456')).delivery;
    expect(saved).toMatchObject({ name: 'Іван Петренко', city: 'Львів', phone: '0991234567' });
  });

  it('невалідна форма не закривається', async () => {
    seedUser();
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Вказати' }));
    await userEvent.click(screen.getByRole('button', { name: 'Зберегти' }));
    expect(screen.getByLabelText('Отримувач')).toBeInTheDocument();
    expect(screen.getByText('Вкажіть місто')).toBeInTheDocument();
  });

  it('імʼя отримувача з доставки має пріоритет над імʼям профілю', () => {
    seedUser();
    seedAccount({ delivery: { ...COMPLETE_DELIVERY, name: 'Петро Отримувач' } });
    open();
    expect(screen.getByText('Петро Отримувач')).toBeInTheDocument();
  });
});

describe('<OrdersPage />', () => {
  it('порожня історія — порожній стан', () => {
    seedUser();
    open('/cabinet/orders');
    expect(screen.getByText('Історія порожня')).toBeInTheDocument();
  });

  it('показує всі замовлення', () => {
    seedUser();
    seedAccount({ orders: [order('MG-2', 2000), order('MG-1', 1000)] });
    open('/cabinet/orders');
    expect(screen.getByText(/MG-2/)).toBeInTheDocument();
    expect(screen.getByText(/MG-1/)).toBeInTheDocument();
    expect(screen.getAllByText(priceText(2000)).length).toBeGreaterThan(0);
    expect(screen.queryByText('Історія порожня')).not.toBeInTheDocument();
  });
});

describe('<FavoritesPage />', () => {
  it('порожнє обране — порожній стан', () => {
    seedUser();
    open('/cabinet/favorites');
    expect(screen.getByText('Обраного ще немає')).toBeInTheDocument();
  });

  it('показує товари: з посиланням, якщо є href, і з описом', () => {
    seedUser();
    seedAccount({
      favorites: [
        fav({ id: 'f1', name: 'ПК з посиланням', href: '/catalog/x', info: 'Короткий опис' }),
        fav({ id: 'f2', name: 'Деталь без посилання', price: 123 }),
      ],
    });
    open('/cabinet/favorites');
    expect(screen.getByRole('link', { name: 'ПК з посиланням' })).toHaveAttribute(
      'href',
      '/catalog/x',
    );
    expect(screen.getByText('Короткий опис')).toBeInTheDocument();
    expect(screen.getByText('Деталь без посилання')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Деталь без посилання' })).not.toBeInTheDocument();
    expect(screen.getByText(priceText(999))).toBeInTheDocument();
  });

  it('«У кошик» додає товар в кошик', async () => {
    seedUser();
    seedAccount({ favorites: [fav()] });
    open('/cabinet/favorites');
    await userEvent.click(screen.getByRole('button', { name: 'У кошик' }));
    expect(screen.getByTestId('cart')).toHaveAttribute('data-count', '1');
  });

  it('«×» прибирає товар з обраного', async () => {
    seedUser();
    seedAccount({ favorites: [fav()] });
    open('/cabinet/favorites');
    await userEvent.click(screen.getByRole('button', { name: 'Прибрати Улюблений ПК з обраного' }));
    expect(screen.getByText('Обраного ще немає')).toBeInTheDocument();
  });
});
