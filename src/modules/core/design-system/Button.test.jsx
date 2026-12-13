import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Button } from './Button';

describe('<Button />', () => {
  it('рендерить <button> і викликає onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Ok</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Ok' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('за замовчуванням має варіант primary і не займає всю ширину', () => {
    render(<Button>Ok</Button>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('primary');
    expect(btn.className).not.toContain('full');
  });

  it('застосовує variant та full', () => {
    render(
      <Button variant="outline" full>
        Ok
      </Button>,
    );
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('outline');
    expect(btn.className).toContain('full');
  });

  it('передає додаткові атрибути (disabled, type)', () => {
    render(
      <Button disabled type="submit">
        Ok
      </Button>,
    );
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('type', 'submit');
  });

  it('з пропсом to рендерить посилання', () => {
    render(
      <MemoryRouter>
        <Button to="/catalog">Каталог</Button>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Каталог' })).toHaveAttribute('href', '/catalog');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
