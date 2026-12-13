import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Footer } from './Footer';

describe('<Footer />', () => {
  it('містить розділи, контакти та копірайт', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    ['Про нас', 'Посилання', 'Контакти'].forEach((t) =>
      expect(screen.getByRole('heading', { name: t })).toBeInTheDocument(),
    );
    expect(screen.getByText(/Configurator@email.com/)).toBeInTheDocument();
    expect(screen.getByText(/Всі права захищені/)).toBeInTheDocument();
  });

  it('має посилання на основні розділи магазину', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    const href = (name) => screen.getByRole('link', { name }).getAttribute('href');
    expect(href('Готові збірки')).toBe('/catalog');
    expect(href('Конфігуратор')).toBe('/configurator');
    expect(href('Комплектуючі')).toBe('/components');
    expect(href('Периферія')).toBe('/peripherals');
  });
});
