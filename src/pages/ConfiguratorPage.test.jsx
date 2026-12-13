import { describe, it, expect, vi } from 'vitest';
import { screen, within, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfiguratorPage } from './ConfiguratorPage';
import { configCategories } from '../data/configurator';
import { renderWithProviders, CartProbe, location, priceText } from '../test/utils';

const REQUIRED = configCategories.filter((c) => c.required).length;
const TOTAL = configCategories.length;

const FULL = 'cpu-2,cooler-2,motherboard-2,ram-3,gpu-2,ssd-1,psu-2,case-3';

const open = (build) =>
  renderWithProviders(
    <>
      <ConfiguratorPage />
      <CartProbe />
    </>,
    { route: build ? `/configurator?build=${build}` : '/configurator' },
  );
const nav = () => screen.getByRole('navigation', { name: 'Категорії компонентів' });
const summary = () => screen.getByRole('complementary', { name: 'Ваша збірка' });
const goTo = (title) =>
  userEvent.click(within(nav()).getByRole('button', { name: new RegExp(`^${title}`) }));
const pick = (name) => userEvent.click(screen.getByRole('button', { name: `Обрати ${name}` }));

describe('<ConfiguratorPage /> — початковий стан', () => {
  it('показує заголовок, усі категорії та порожній прогрес', () => {
    open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Збери свого звіра сам!');
    expect(within(nav()).getAllByRole('button')).toHaveLength(TOTAL);
    expect(summary()).toHaveTextContent(`0/${TOTAL}`);
    expect(summary()).toHaveTextContent(`0/${REQUIRED}`);
    expect(screen.getByText('✓ Комплектуючі сумісні')).toBeInTheDocument();
    expect(
      screen.getByText(`Оберіть обовʼязкові компоненти: 0 з ${REQUIRED}.`),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Купити' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Очистити' })).toBeDisabled();
  });

  it('першою відкрита категорія «Процесор», обовʼязкові/необовʼязкові підписані', () => {
    open();
    expect(screen.getByRole('region', { name: 'Процесор' })).toBeInTheDocument();
    expect(within(nav()).getByRole('button', { name: /^Процесор/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(within(nav()).getByRole('button', { name: /^Процесор.*Не обрано/ })).toBeInTheDocument();
    expect(
      within(nav()).getByRole('button', { name: /^Накопичувач HDD.*Необовʼязково/ }),
    ).toBeInTheDocument();
  });

  it('не показує орієнтовне споживання, поки немає CPU чи GPU', () => {
    open();
    expect(screen.queryByText(/Орієнтовне споживання/)).not.toBeInTheDocument();
  });
});

describe('<ConfiguratorPage /> — вибір компонентів', () => {
  it('вибір додає компонент у збірку, суму і прогрес; повторний клік знімає', async () => {
    open();
    await pick('AMD Ryzen 5 5500');
    expect(summary()).toHaveTextContent('AMD Ryzen 5 5500');
    expect(summary()).toHaveTextContent(priceText(4999));
    expect(summary()).toHaveTextContent(`1/${TOTAL}`);
    expect(screen.getByRole('button', { name: 'Прибрати AMD Ryzen 5 5500' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Очистити' })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Прибрати AMD Ryzen 5 5500' }));
    expect(summary()).toHaveTextContent(`0/${TOTAL}`);
  });

  it('вибір іншого варіанту в категорії замінює попередній', async () => {
    open();
    await pick('AMD Ryzen 5 5500');
    await pick('AMD Ryzen 5 7600');
    expect(summary()).toHaveTextContent('AMD Ryzen 5 7600');
    expect(summary()).not.toHaveTextContent('AMD Ryzen 5 5500');
  });

  it('хрестик у блоці «поточний вибір» прибирає компонент', async () => {
    open();
    await pick('AMD Ryzen 5 5500');
    await userEvent.click(screen.getByRole('button', { name: 'Прибрати: AMD Ryzen 5 5500' }));
    expect(screen.queryByRole('button', { name: /^Прибрати: / })).not.toBeInTheDocument();
    expect(summary()).toHaveTextContent(`0/${TOTAL}`);
  });

  it('після вибору процесора й відеокарти показує споживання та рекомендований БЖ', async () => {
    open();
    await pick('AMD Ryzen 5 7600');
    await goTo('Відеокарта');
    await pick('GeForce RTX 4060 8GB');
    expect(screen.getByText(/~280 Вт · БЖ від 400 Вт/)).toBeInTheDocument();
  });

  it('перемикання категорій показує їхні варіанти', async () => {
    open();
    await goTo('Відеокарта');
    expect(screen.getByRole('region', { name: 'Відеокарта' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Обрати GeForce RTX 3060 12GB' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Обрати AMD Ryzen 5 5500' }),
    ).not.toBeInTheDocument();
  });

  it('для необовʼязкової категорії показує її emptyLabel', async () => {
    open();
    await goTo('Накопичувач HDD');
    const region = screen.getByRole('region', { name: 'Накопичувач HDD' });
    expect(region).toHaveTextContent('Без HDD накопичувача');
  });
});

describe('<ConfiguratorPage /> — фільтри категорії', () => {
  it('чипи брендів фільтрують список, повторний клік скидає', async () => {
    open();
    const group = screen.getByRole('group', { name: 'Бренд' });
    await userEvent.click(within(group).getByRole('button', { name: 'Intel' }));
    expect(
      screen.queryByRole('button', { name: 'Обрати AMD Ryzen 5 5500' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Обрати Intel Core i3-12100F' })).toBeInTheDocument();

    await userEvent.click(within(group).getByRole('button', { name: 'Intel' }));
    expect(screen.getByRole('button', { name: 'Обрати AMD Ryzen 5 5500' })).toBeInTheDocument();
  });

  it('«Всі» скидає фільтр за брендом', async () => {
    open();
    const group = screen.getByRole('group', { name: 'Бренд' });
    await userEvent.click(within(group).getByRole('button', { name: 'AMD' }));
    await userEvent.click(within(group).getByRole('button', { name: 'Всі' }));
    expect(screen.getByRole('button', { name: 'Обрати Intel Core i3-12100F' })).toBeInTheDocument();
  });

  it('пошук фільтрує за назвою, а без результатів — повідомлення', async () => {
    open();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Пошук' }), 'i9');
    expect(screen.getByRole('button', { name: 'Обрати Intel Core i9-14900K' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Обрати Intel Core i3-12100F' }),
    ).not.toBeInTheDocument();

    await userEvent.clear(screen.getByRole('searchbox', { name: 'Пошук' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Пошук' }), 'qqqqq');
    expect(screen.getByText('Нічого не знайдено.')).toBeInTheDocument();
  });

  it('фільтри зберігаються окремо для кожної категорії', async () => {
    open();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Пошук' }), 'i9');
    await goTo('Відеокарта');
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue('');
    await goTo('Процесор');
    expect(screen.getByRole('searchbox', { name: 'Пошук' })).toHaveValue('i9');
  });

  it('якщо в категорії один бренд — чипів немає', async () => {
    open();
    await goTo('Програмне забезпечення'); // лише Microsoft
    expect(screen.queryByRole('group', { name: 'Бренд' })).not.toBeInTheDocument();
  });
});

describe('<ConfiguratorPage /> — сумісність', () => {
  it('несумісні процесор і плата: помилка, блокування покупки, позначка на варіанті', async () => {
    open();
    await pick('AMD Ryzen 5 5500'); // AM4
    await goTo('Материнська плата');
    await pick('ASUS TUF Gaming B650-Plus'); // AM5

    expect(
      within(summary()).getByText(/✕ Процесор \(AM4\) не підходить до плати \(AM5\)/),
    ).toBeInTheDocument();
    expect(screen.queryByText('✓ Комплектуючі сумісні')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Купити' })).toBeDisabled();
    expect(screen.getByText('Усуньте несумісність компонентів.')).toBeInTheDocument();
    // варіанти плат, несумісні з обраним CPU, позначені
    expect(screen.getAllByText(/Несумісно:/).length).toBeGreaterThan(0);
  });

  it('слабкий кулер дає попередження, але не блокує сам по собі', async () => {
    open();
    await pick('AMD Ryzen 7 7800X3D'); // 120 Вт
    await goTo('Кулер');
    await pick('AMD Wraith Stealth'); // 65 Вт
    expect(within(summary()).getByText(/! Кулер розрахований на 65 Вт/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Купити' })).toBeDisabled(); // бо не всі обовʼязкові
    expect(
      screen.getByText(`Оберіть обовʼязкові компоненти: 2 з ${REQUIRED}.`),
    ).toBeInTheDocument();
  });

  it('замалий блок живлення — попередження', async () => {
    open();
    await pick('Intel Core i9-14900K');
    await goTo('Відеокарта');
    await pick('GeForce RTX 4070 Ti Super 16GB');
    await goTo('Блок живлення');
    await pick('Chieftec 500W');
    expect(within(summary()).getByText(/! Блок живлення 500 Вт замалий/)).toBeInTheDocument();
  });
});

describe('<ConfiguratorPage /> — URL збірки', () => {
  it('відновлює збірку з ?build=, ігноруючи невідомі id', () => {
    open('bogus-1,cpu-1,,not-real');
    expect(summary()).toHaveTextContent('AMD Ryzen 5 5500');
    expect(summary()).toHaveTextContent(`1/${TOTAL}`);
  });

  it('повна сумісна збірка з URL дозволяє купівлю', () => {
    open(FULL);
    expect(summary()).toHaveTextContent(`8/${TOTAL}`);
    expect(summary()).toHaveTextContent(`${REQUIRED}/${REQUIRED}`);
    expect(screen.getByText('✓ Комплектуючі сумісні')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Купити' })).toBeEnabled();
    expect(screen.queryByText(/Оберіть обовʼязкові/)).not.toBeInTheDocument();
  });

  it('«Купити» додає всі компоненти в кошик і веде на /cart', async () => {
    open(FULL);
    await userEvent.click(screen.getByRole('button', { name: 'Купити' }));
    expect(location(screen)).toHaveTextContent('/cart');
    expect(screen.getByTestId('cart')).toHaveAttribute('data-count', '8');
  });

  it('«Очистити» скидає збірку', async () => {
    open(FULL);
    await userEvent.click(screen.getByRole('button', { name: 'Очистити' }));
    expect(summary()).toHaveTextContent(`0/${TOTAL}`);
    expect(screen.getByRole('button', { name: 'Очистити' })).toBeDisabled();
  });
});

describe('<ConfiguratorPage /> — «Поділитися»', () => {
  const stubClipboard = (writeText) =>
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

  it('копіює посилання зі збіркою, показує підтвердження і через 2 с повертає підпис', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue();
    stubClipboard(writeText);
    open('cpu-1,gpu-1');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Поділитися' }));
    });
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/?build=cpu-1,gpu-1`);
    expect(screen.getByRole('button', { name: 'Посилання скопійовано' })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('button', { name: 'Поділитися' })).toBeInTheDocument();
  });

  it('для порожньої збірки посилання без параметра build', async () => {
    const writeText = vi.fn().mockResolvedValue();
    stubClipboard(writeText);
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Поділитися' }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/`);
  });

  it('якщо буфер обміну недоступний — нічого не ламається', async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error('denied')));
    open('cpu-1');
    await userEvent.click(screen.getByRole('button', { name: 'Поділитися' }));
    expect(screen.getByRole('button', { name: 'Поділитися' })).toBeInTheDocument();
  });
});
