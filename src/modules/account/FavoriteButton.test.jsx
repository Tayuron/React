import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FavoriteButton } from './FavoriteButton';
import { useAccount } from './AccountContext';
import { renderWithProviders, seedUser, location } from '../../test/utils';

const product = { id: 'p1', name: 'Товар', price: 100 };
function Favs() {
  const { favorites } = useAccount();
  return <output>{favorites.map((f) => f.id).join(',')}</output>;
}

describe('<FavoriteButton />', () => {
  it('гість: кнопка неактивна, клік веде на /login з поверненням на поточну сторінку', async () => {
    renderWithProviders(<FavoriteButton product={product} />, { route: '/catalog' });
    const btn = screen.getByRole('button', { name: 'Додати в обране' });
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(btn);
    expect(location(screen)).toHaveTextContent('/login');
    expect(JSON.parse(location(screen).dataset.state)).toEqual({ from: '/catalog' });
  });

  it('авторизований: клік додає в обране і міняє стан кнопки', async () => {
    seedUser();
    renderWithProviders(
      <>
        <FavoriteButton product={product} />
        <Favs />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Додати в обране' }));
    const on = screen.getByRole('button', { name: 'Прибрати з обраного' });
    expect(on).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('p1');
    expect(location(screen)).toHaveTextContent('/');
  });

  it('повторний клік прибирає з обраного', async () => {
    seedUser();
    renderWithProviders(
      <>
        <FavoriteButton product={product} />
        <Favs />
      </>,
    );
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button', { name: 'Додати в обране' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
