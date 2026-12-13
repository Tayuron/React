import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProductImage } from './ProductImage';

describe('<ProductImage />', () => {
  it('показує <img> з src та alt', () => {
    render(<ProductImage src="/a.png" alt="Фото" className="pic" />);
    const img = screen.getByRole('img', { name: 'Фото' });
    expect(img).toHaveAttribute('src', '/a.png');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveClass('pic');
  });

  it('без src показує SVG-ілюстрацію за kind', () => {
    const { container } = render(<ProductImage kind="cpu" alt="Процесор" />);
    expect(screen.getByRole('img', { name: 'Процесор' })).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('data-kind', 'cpu');
  });

  it('kind="pc" використовує ілюстрацію корпусу', () => {
    const { container } = render(<ProductImage kind="pc" />);
    expect(container.querySelector('svg')).toHaveAttribute('data-kind', 'pc');
  });

  it('без src і kind показує перші дві літери label', () => {
    render(<ProductImage label="Intel" />);
    expect(screen.getByText('In')).toBeInTheDocument();
  });

  it('без alt не виставляє role та aria-label', () => {
    const { container } = render(<ProductImage kind="gpu" />);
    const box = container.firstChild;
    expect(box).not.toHaveAttribute('role');
    expect(box).not.toHaveAttribute('aria-label');
  });

  it('при помилці завантаження переходить на запасну ілюстрацію', () => {
    const { container } = render(<ProductImage src="/broken.png" alt="Фото" kind="gpu" />);
    fireEvent.error(screen.getByRole('img', { name: 'Фото' }));
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute('data-kind', 'gpu');
  });

  it('після зміни src знову пробує завантажити зображення', () => {
    const { container, rerender } = render(<ProductImage src="/broken.png" alt="Фото" />);
    fireEvent.error(container.querySelector('img'));
    expect(container.querySelector('img')).toBeNull();
    rerender(<ProductImage src="/ok.png" alt="Фото" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/ok.png');
  });
});
