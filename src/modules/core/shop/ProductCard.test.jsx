import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductCard } from './ProductCard';
import { products } from '../../../data/products';
import { renderWithProviders, seedUser, location, priceText } from '../../../test/utils';

const product = products[0];

describe('<ProductCard />', () => {
  it('показує назву, характеристики та ціну', () => {
    renderWithProviders(<ProductCard product={product} />);
    expect(screen.getByRole('heading', { name: product.name })).toBeInTheDocument();
    product.card.forEach((line) => expect(screen.getByText(line)).toBeInTheDocument());
    expect(screen.getByText(priceText(product.price))).toBeInTheDocument();
  });

  it('зображення і заголовок ведуть на сторінку товару', () => {
    renderWithProviders(<ProductCard product={product} />);
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([`/catalog/${product.id}`, `/catalog/${product.id}`]);
  });

  it('«У кошик» додає збірку', async () => {
    renderWithProviders(<ProductCard product={product} />);
    await userEvent.click(screen.getByRole('button', { name: 'У кошик' }));
    expect(screen.getByRole('button', { name: 'У кошику · 1' })).toBeInTheDocument();
  });

  it('гостя кнопка «обране» веде на логін', async () => {
    renderWithProviders(<ProductCard product={product} />);
    await userEvent.click(screen.getByRole('button', { name: 'Додати в обране' }));
    expect(location(screen)).toHaveTextContent('/login');
  });

  it('авторизований додає збірку в обране', async () => {
    seedUser();
    renderWithProviders(<ProductCard product={product} />);
    await userEvent.click(screen.getByRole('button', { name: 'Додати в обране' }));
    expect(screen.getByRole('button', { name: 'Прибрати з обраного' })).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem('mg_account_abcdef123456')).favorites[0];
    expect(saved).toMatchObject({
      id: product.id,
      href: `/catalog/${product.id}`,
      info: product.card.slice(0, 2).join(' · '),
    });
  });
});
