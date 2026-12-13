import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { OrderCard } from './OrderCard';
import { priceText } from '../../test/utils';

const order = {
  id: 'MG-123456',
  createdAt: '2026-01-15T12:00:00.000Z',
  status: 'Очікує підтвердження оплати',
  total: 2500,
  items: [
    { id: 'a', name: 'Процесор', price: 1000, qty: 2, kind: 'cpu' },
    { id: 'b', name: 'Кулер', price: 500, qty: 1, kind: 'cooler' },
  ],
  delivery: {
    name: 'Іван',
    phone: '+380991234567',
    carrier: 'Укрпошта',
    city: 'Київ',
    address: 'Відділення 5',
  },
};
const price = priceText;

describe('<OrderCard />', () => {
  it('показує номер, статус, позиції, доставку та суму', () => {
    render(<OrderCard order={order} />);
    expect(screen.getByText(/MG-123456/)).toBeInTheDocument();
    expect(screen.getByText(order.status)).toBeInTheDocument();
    expect(screen.getByText('Процесор')).toBeInTheDocument();
    expect(screen.getByText('× 2')).toBeInTheDocument();
    expect(screen.getByText(price(2000))).toBeInTheDocument(); // 1000 × 2
    expect(screen.getByText(price(500))).toBeInTheDocument();
    expect(screen.getByText(price(2500))).toBeInTheDocument();
    expect(screen.getByText('Укрпошта · Київ, Відділення 5')).toBeInTheDocument();
    expect(screen.getByText('Іван, +380991234567')).toBeInTheDocument();
  });

  it('за замовчуванням не показує етапи', () => {
    render(<OrderCard order={order} />);
    expect(screen.queryByText('Оплата підтверджена')).not.toBeInTheDocument();
    expect(screen.queryByText('Оформлено')).not.toBeInTheDocument();
  });

  it('з withSteps показує чотири етапи, виконаний лише перший', () => {
    render(<OrderCard order={order} withSteps />);
    const steps = screen.getAllByRole('listitem').filter((li) => li.querySelector('b + small'));
    expect(steps).toHaveLength(4);
    expect(within(steps[0]).getByText('Оформлено')).toBeInTheDocument();
    expect(steps[0].className).toContain('done');
    steps.slice(1).forEach((li) => {
      expect(li.className).not.toContain('done');
      expect(within(li).getByText('Очікується')).toBeInTheDocument();
    });
  });
});
