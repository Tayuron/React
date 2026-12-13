import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PartCard } from './PartCard';
import { renderWithProviders, seedUser, priceText } from '../../../test/utils';

const item = {
  id: 'c1',
  name: 'Intel Core i9',
  brand: 'Intel',
  info: '24 ядра',
  price: 24999,
  image: '/img.webp',
  kind: 'cpu',
};

describe('<PartCard />', () => {
  it('показує назву, опис, ціну і зображення', () => {
    renderWithProviders(<PartCard item={item} />);
    expect(screen.getByRole('heading', { name: item.name })).toBeInTheDocument();
    expect(screen.getByText('24 ядра')).toBeInTheDocument();
    expect(screen.getByText(priceText(24999))).toBeInTheDocument();
    expect(screen.getByRole('img', { name: item.name })).toHaveAttribute('src', '/img.webp');
  });

  it('додає товар у кошик', async () => {
    renderWithProviders(<PartCard item={item} />);
    await userEvent.click(screen.getByRole('button', { name: 'У кошик' }));
    expect(screen.getByRole('button', { name: 'У кошику · 1' })).toBeInTheDocument();
  });

  it('авторизований зберігає товар в обране з потрібними полями', async () => {
    seedUser();
    renderWithProviders(<PartCard item={item} />);
    await userEvent.click(screen.getByRole('button', { name: 'Додати в обране' }));
    const [fav] = JSON.parse(localStorage.getItem('mg_account_abcdef123456')).favorites;
    expect(fav).toEqual({
      id: 'c1',
      name: item.name,
      price: 24999,
      info: '24 ядра',
      image: '/img.webp',
      kind: 'cpu',
    });
  });
});
