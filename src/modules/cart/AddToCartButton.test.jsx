import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddToCartButton } from './AddToCartButton';
import { useCart } from './CartContext';
import { renderWithProviders } from '../../test/utils';

const product = { id: 'x1', name: 'Товар', price: 500 };
function Count() {
  const { count } = useCart();
  return <output>{count}</output>;
}

describe('<AddToCartButton />', () => {
  it('спочатку пропонує додати в кошик', () => {
    renderWithProviders(<AddToCartButton product={product} />);
    expect(screen.getByRole('button', { name: 'У кошик' })).toBeInTheDocument();
  });

  it('після кліку додає товар і показує кількість', async () => {
    renderWithProviders(
      <>
        <AddToCartButton product={product} />
        <Count />
      </>,
    );
    const btn = screen.getByRole('button');
    await userEvent.click(btn);
    expect(screen.getByRole('button', { name: 'У кошику · 1' })).toBeInTheDocument();
    await userEvent.click(btn);
    expect(screen.getByRole('button', { name: 'У кошику · 2' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2');
  });

  it('підтримує full-ширину', () => {
    renderWithProviders(<AddToCartButton product={product} full />);
    expect(screen.getByRole('button').className).toContain('full');
  });
});
