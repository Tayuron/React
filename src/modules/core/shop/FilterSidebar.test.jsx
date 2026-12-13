import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterSidebar } from './FilterSidebar';

function makeFilters(over = {}) {
  return {
    state: { query: '', min: '', max: '', selected: {} },
    groups: [
      {
        key: 'cpu',
        title: 'Процесор',
        options: [
          { value: 'AMD', count: 2 },
          { value: 'Intel', count: 1 },
        ],
      },
    ],
    setQuery: vi.fn(),
    setMin: vi.fn(),
    setMax: vi.fn(),
    toggle: vi.fn(),
    reset: vi.fn(),
    isActive: false,
    ...over,
  };
}

describe('<FilterSidebar />', () => {
  it('показує групи фільтрів із лічильниками', () => {
    render(<FilterSidebar filters={makeFilters()} />);
    expect(screen.getByRole('group', { name: 'Процесор' })).toBeInTheDocument();
    expect(screen.getByLabelText(/AMD/)).not.toBeChecked();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('кнопка «Скинути» видима лише коли фільтри активні', async () => {
    const f = makeFilters({ isActive: true });
    const { rerender } = render(<FilterSidebar filters={f} />);
    await userEvent.click(screen.getByRole('button', { name: 'Скинути' }));
    expect(f.reset).toHaveBeenCalledOnce();

    rerender(<FilterSidebar filters={makeFilters({ isActive: false })} />);
    expect(screen.queryByRole('button', { name: 'Скинути' })).not.toBeInTheDocument();
  });

  it('передає зміни пошуку та діапазону ціни', () => {
    const f = makeFilters();
    render(<FilterSidebar filters={f} />);
    fireEvent.change(screen.getByLabelText('Пошук за назвою'), { target: { value: 'ryzen' } });
    fireEvent.change(screen.getByLabelText('Ціна від'), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Ціна до'), { target: { value: '900' } });
    expect(f.setQuery).toHaveBeenCalledWith('ryzen');
    expect(f.setMin).toHaveBeenCalledWith('100');
    expect(f.setMax).toHaveBeenCalledWith('900');
  });

  it('клік по чекбоксу викликає toggle(key, value)', async () => {
    const f = makeFilters();
    render(<FilterSidebar filters={f} />);
    await userEvent.click(screen.getByLabelText(/Intel/));
    expect(f.toggle).toHaveBeenCalledWith('cpu', 'Intel');
  });

  it('відмічає вибрані значення', () => {
    const f = makeFilters({
      state: { query: '', min: '', max: '', selected: { cpu: ['AMD'] } },
    });
    render(<FilterSidebar filters={f} />);
    expect(screen.getByLabelText(/AMD/)).toBeChecked();
    expect(screen.getByLabelText(/Intel/)).not.toBeChecked();
  });

  it('відправка форми не перезавантажує сторінку', () => {
    const { container } = render(<FilterSidebar filters={makeFilters()} />);
    const notPrevented = fireEvent.submit(container.querySelector('form'));
    expect(notPrevented).toBe(false); // false → preventDefault було викликано
  });
});
