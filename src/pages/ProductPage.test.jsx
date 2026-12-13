import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';
import { ProductPage } from './ProductPage';
import { products } from '../data/products';
import { renderWithProviders, CartProbe, priceText } from '../test/utils';

const product = products[0]; // terminator-lite, 35999
const tree = (
  <>
    <Routes>
      <Route path="/catalog/:id" element={<ProductPage />} />
    </Routes>
    <CartProbe />
  </>
);
const open = (id = product.id) => renderWithProviders(tree, { route: `/catalog/${id}` });

describe('<ProductPage />', () => {
  it('показує заголовок, хлібні крихти і характеристики збірки', () => {
    open();
    expect(screen.getByRole('heading', { level: 1, name: product.title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Готові збірки' })).toHaveAttribute('href', '/catalog');
    product.specs.forEach(([name]) => expect(screen.getByText(name)).toBeInTheDocument());
    expect(screen.getByRole('img', { name: product.name })).toBeInTheDocument();
  });

  it('початкова ціна дорівнює базовій, опції — «Базова ОЗП» і «Без HDD»', () => {
    open();
    expect(screen.getByText(`Ціна: ${priceText(product.price)}`)).toBeInTheDocument();
    expect(screen.getByLabelText('Додати ОЗП')).toHaveDisplayValue('Базова ОЗП (+0 грн)');
    expect(screen.getByLabelText('Додати HDD')).toHaveDisplayValue('Без HDD');
  });

  it('вибір ОЗП та HDD перераховує ціну', async () => {
    open();
    await userEvent.selectOptions(screen.getByLabelText('Додати ОЗП'), '2'); // +5000
    expect(screen.getByText(`Ціна: ${priceText(product.price + 5000)}`)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Додати HDD'), '1'); // +1500
    expect(screen.getByText(`Ціна: ${priceText(product.price + 6500)}`)).toBeInTheDocument();
  });

  it('додає в кошик збірку з вибраною конфігурацією в назві та id', async () => {
    open();
    await userEvent.selectOptions(screen.getByLabelText('Додати ОЗП'), '1');
    await userEvent.selectOptions(screen.getByLabelText('Додати HDD'), '2');
    await userEvent.click(screen.getByRole('button', { name: 'У кошик' }));

    const cart = screen.getByTestId('cart');
    expect(cart).toHaveAttribute('data-total', String(product.price + 2000 + 2800));
    const line = cart.querySelector('span');
    expect(line).toHaveAttribute('data-id', `${product.id}-r1-h2`);
    expect(line).toHaveTextContent(`${product.name} (Більше ОЗП, 2TB HDD)`);
  });

  it('однакова конфігурація збільшує кількість, інша — окрема позиція', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'У кошик' }));
    await userEvent.click(screen.getByRole('button', { name: 'У кошику · 1' }));
    expect(screen.getByRole('button', { name: 'У кошику · 2' })).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Додати HDD'), '1');
    expect(screen.getByRole('button', { name: 'У кошик' })).toBeInTheDocument(); // нова позиція
    await userEvent.click(screen.getByRole('button', { name: 'У кошик' }));
    expect(screen.getByTestId('cart')).toHaveAttribute('data-count', '3');
    expect(screen.getByTestId('cart').querySelectorAll('span')).toHaveLength(2);
  });

  it('для невідомого id показує повідомлення і посилання на каталог', () => {
    open('no-such-pc');
    expect(screen.getByRole('heading', { name: 'Збірку не знайдено' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'До каталогу' })).toHaveAttribute('href', '/catalog');
    expect(screen.queryByLabelText('Додати ОЗП')).not.toBeInTheDocument();
  });
});
