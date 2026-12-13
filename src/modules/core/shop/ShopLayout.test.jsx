import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShopLayout } from './ShopLayout';

const items = [
  { id: 1, name: 'Alpha', price: 100, brand: 'A' },
  { id: 2, name: 'Beta', price: 200, brand: 'B' },
  { id: 3, name: 'Gamma', price: 300, brand: 'A' },
];
const fields = [{ key: 'brand', title: 'Бренд' }];

function setup() {
  render(
    <ShopLayout
      title="Тест"
      items={items}
      fields={fields}
      renderItem={(i) => <div data-testid="item">{i.name}</div>}
    />,
  );
  return userEvent.setup();
}

describe('<ShopLayout />', () => {
  it('показує заголовок, лічильник і всі товари', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Тест' })).toBeInTheDocument();
    expect(screen.getByText('Знайдено товарів: 3')).toBeInTheDocument();
    expect(screen.getAllByTestId('item')).toHaveLength(3);
  });

  it('пошук звужує список і оновлює лічильник', async () => {
    const user = setup();
    await user.type(screen.getByLabelText('Пошук за назвою'), 'beta');
    expect(screen.getByText('Знайдено товарів: 1')).toBeInTheDocument();
    expect(screen.getByTestId('item')).toHaveTextContent('Beta');
  });

  it('фільтр за значенням групи', async () => {
    const user = setup();
    await user.click(screen.getByLabelText(/^A/));
    expect(screen.getAllByTestId('item').map((n) => n.textContent)).toEqual(['Alpha', 'Gamma']);
  });

  it('якщо нічого не знайдено — повідомлення і кнопка скидання фільтрів', async () => {
    const user = setup();
    await user.type(screen.getByLabelText('Пошук за назвою'), 'zzz');
    expect(screen.getByText('За вашими фільтрами нічого не знайдено.')).toBeInTheDocument();
    expect(screen.queryAllByTestId('item')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Скинути фільтри' }));
    expect(screen.getAllByTestId('item')).toHaveLength(3);
    expect(screen.getByLabelText('Пошук за назвою')).toHaveValue('');
  });
});
