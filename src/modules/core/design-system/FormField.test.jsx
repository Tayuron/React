import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormField } from './FormField';

describe('<FormField />', () => {
  it('зв’язує label з input через id і name', () => {
    render(<FormField id="email" label="Email" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('id', 'email');
    expect(input).toHaveAttribute('name', 'email');
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('передає значення й обробник change в input', async () => {
    const onChange = vi.fn();
    render(<FormField id="name" label="Ім’я" value="" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('Ім’я'), 'a');
    expect(onChange).toHaveBeenCalled();
  });

  it('показує помилку з role=alert і aria-атрибутами', () => {
    render(<FormField id="email" label="Email" error="Невірний email" />);
    const input = screen.getByLabelText('Email');
    expect(screen.getByRole('alert')).toHaveTextContent('Невірний email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
  });

  it('рендерить іконку та trailing-елемент', () => {
    render(
      <FormField
        id="pw"
        label="Пароль"
        icon={<i data-testid="icon" />}
        trailing={<button type="button">Око</button>}
      />,
    );
    expect(screen.getByTestId('icon')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Око' })).toBeInTheDocument();
  });

  it('без іконки й помилки не рендерить зайвого', () => {
    render(<FormField id="x" label="X" />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
