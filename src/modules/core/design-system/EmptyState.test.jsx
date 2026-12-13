import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EmptyState } from './EmptyState';

const renderIt = (props) =>
  render(
    <MemoryRouter>
      <EmptyState {...props} />
    </MemoryRouter>,
  );

describe('<EmptyState />', () => {
  it('показує заголовок, текст і посилання', () => {
    renderIt({ title: 'Порожньо', text: 'Нічого немає', to: '/catalog', label: 'До каталогу' });
    expect(screen.getByRole('heading', { name: 'Порожньо' })).toBeInTheDocument();
    expect(screen.getByText('Нічого немає')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'До каталогу' })).toHaveAttribute('href', '/catalog');
  });

  it('не рендерить текст і посилання, якщо їх не передано', () => {
    renderIt({ title: 'Порожньо' });
    expect(screen.getByRole('heading', { name: 'Порожньо' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText('Нічого немає')).not.toBeInTheDocument();
  });
});
