import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HomePage } from './HomePage';
import { CatalogPage } from './CatalogPage';
import { ComponentsPage } from './ComponentsPage';
import { PeripheralsPage } from './PeripheralsPage';
import { PageNotFound } from './PageNotFound';
import { products } from '../data/products';
import { componentItems, peripheralItems } from '../data/parts';
import { renderWithProviders } from '../test/utils';

describe('<HomePage />', () => {
  it('показує банер, заголовок і кнопки переходу', () => {
    renderWithProviders(<HomePage />);
    expect(screen.getByRole('img', { name: 'Готові збірки зі знижками' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/ДИХАЮТЬ ШВИДКІСТЮ/);
    expect(screen.getByRole('link', { name: 'ПЕРЕГЛЯНУТИ КАТАЛОГ' })).toHaveAttribute(
      'href',
      '/catalog',
    );
    expect(screen.getByRole('link', { name: 'КОНФІГУРАТОР' })).toHaveAttribute(
      'href',
      '/configurator',
    );
  });
});

describe('<PageNotFound />', () => {
  it('показує 404 і посилання на головну', () => {
    renderWithProviders(<PageNotFound />);
    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
    expect(screen.getByText('Сторінку не знайдено')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Повернутися на головну' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});

describe('<CatalogPage />', () => {
  it('показує всі готові збірки та фільтри за процесором і відеокартою', () => {
    renderWithProviders(<CatalogPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Готові збірки' })).toBeInTheDocument();
    expect(screen.getByText(`Знайдено товарів: ${products.length}`)).toBeInTheDocument();
    products.forEach((p) =>
      expect(screen.getByRole('heading', { name: p.name })).toBeInTheDocument(),
    );
    expect(screen.getByRole('group', { name: 'Процесор' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Відеокарта' })).toBeInTheDocument();
  });

  it('фільтр за процесором залишає лише відповідні збірки', async () => {
    renderWithProviders(<CatalogPage />);
    await userEvent.click(screen.getByLabelText(/Intel Core i5/));
    expect(screen.getByText('Знайдено товарів: 1')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'JAG-PANZER' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'TERMINATOR-lite' })).not.toBeInTheDocument();
  });
});

describe('<ComponentsPage />', () => {
  it('показує комплектуючі та фільтри «Категорія» і «Виробник»', () => {
    renderWithProviders(<ComponentsPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Комплектуючі' })).toBeInTheDocument();
    expect(screen.getByText(`Знайдено товарів: ${componentItems.length}`)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Категорія' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Виробник' })).toBeInTheDocument();
  });

  it('пошук знаходить товар за назвою', async () => {
    renderWithProviders(<ComponentsPage />);
    await userEvent.type(screen.getByLabelText('Пошук за назвою'), componentItems[0].name);
    expect(screen.getByRole('heading', { name: componentItems[0].name })).toBeInTheDocument();
  });
});

describe('<PeripheralsPage />', () => {
  it('показує периферію та фільтри «Категорія» і «Бренд»', () => {
    renderWithProviders(<PeripheralsPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Геймерська периферія' }),
    ).toBeInTheDocument();
    expect(screen.getByText(`Знайдено товарів: ${peripheralItems.length}`)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Категорія' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Бренд' })).toBeInTheDocument();
  });
});
