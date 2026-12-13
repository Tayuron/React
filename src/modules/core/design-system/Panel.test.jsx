import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Panel } from './Panel';

describe('<Panel />', () => {
  it('показує заголовок, action і вміст', () => {
    render(
      <Panel title="Мої дані" action={<button>Змінити</button>}>
        <p>Вміст</p>
      </Panel>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Мої дані' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Змінити' })).toBeInTheDocument();
    expect(screen.getByText('Вміст')).toBeInTheDocument();
  });

  it('без title і action не рендерить header', () => {
    const { container } = render(<Panel>Тіло</Panel>);
    expect(container.querySelector('header')).toBeNull();
    expect(screen.getByText('Тіло')).toBeInTheDocument();
  });

  it('рендерить лише action, якщо title не задано', () => {
    render(<Panel action={<button>Дія</button>}>Тіло</Panel>);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Дія' })).toBeInTheDocument();
  });

  it('додає власний className', () => {
    const { container } = render(<Panel className="extra">Тіло</Panel>);
    expect(container.querySelector('section')).toHaveClass('extra');
  });
});
