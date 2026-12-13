import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeliveryForm } from './DeliveryForm';

const empty = { name: '', phone: '', carrier: 'Нова пошта', city: '', address: '' };
const filled = {
  name: 'Іван Петренко',
  phone: '+38 099 123 45 67',
  carrier: 'Нова пошта',
  city: 'Київ',
  address: 'Відділення № 1',
};

function setup(initial = empty) {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  render(<DeliveryForm initial={initial} onSave={onSave} onCancel={onCancel} />);
  return { onSave, onCancel, user: userEvent.setup() };
}
const submit = (user) => user.click(screen.getByRole('button', { name: 'Зберегти' }));

describe('<DeliveryForm />', () => {
  it('показує початкові значення та три служби доставки', () => {
    setup(filled);
    expect(screen.getByLabelText('Отримувач')).toHaveValue('Іван Петренко');
    expect(screen.getByLabelText('Служба доставки')).toHaveValue('Нова пошта');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Нова пошта',
      'Укрпошта',
      'Meest',
    ]);
  });

  it('порожня форма: показує всі помилки валідації й не зберігає', async () => {
    const { onSave, user } = setup();
    await submit(user);
    expect(screen.getByText('Вкажіть імʼя отримувача')).toBeInTheDocument();
    expect(screen.getByText('Введіть коректний номер телефону')).toBeInTheDocument();
    expect(screen.getByText('Вкажіть місто')).toBeInTheDocument();
    expect(screen.getByText('Вкажіть відділення або адресу')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it.each([
    ['занадто короткий', '12345'],
    ['занадто довгий', '12345678901234'],
  ])('телефон %s — помилка', async (_, phone) => {
    const { onSave, user } = setup({ ...filled, phone });
    await submit(user);
    expect(screen.getByText('Введіть коректний номер телефону')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('імʼя з одного символу — помилка', async () => {
    const { user } = setup({ ...filled, name: ' A ' });
    await submit(user);
    expect(screen.getByText('Вкажіть імʼя отримувача')).toBeInTheDocument();
  });

  it('валідні дані: зберігає обрізані значення', async () => {
    const { onSave, user } = setup({
      ...filled,
      name: '  Іван  ',
      city: ' Київ ',
      address: ' Відділення ',
      phone: ' +380991234567 ',
    });
    await submit(user);
    expect(onSave).toHaveBeenCalledWith({
      name: 'Іван',
      phone: '+380991234567',
      carrier: 'Нова пошта',
      city: 'Київ',
      address: 'Відділення',
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('редагування полів і вибір служби доставки потрапляє у збережені дані', async () => {
    const { onSave, user } = setup();
    await user.type(screen.getByLabelText('Отримувач'), 'Марія');
    await user.type(screen.getByLabelText('Телефон'), '0991234567');
    await user.selectOptions(screen.getByLabelText('Служба доставки'), 'Meest');
    await user.type(screen.getByLabelText('Місто'), 'Одеса');
    await user.type(screen.getByLabelText('Відділення або адреса'), 'вул. Дерибасівська 1');
    await submit(user);
    expect(onSave).toHaveBeenCalledWith({
      name: 'Марія',
      phone: '0991234567',
      carrier: 'Meest',
      city: 'Одеса',
      address: 'вул. Дерибасівська 1',
    });
  });

  it('після виправлення помилки повторна відправка очищає повідомлення', async () => {
    const { onSave, user } = setup({ ...filled, city: '' });
    await submit(user);
    expect(screen.getByText('Вкажіть місто')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Місто'), 'Харків');
    await submit(user);
    expect(screen.queryByText('Вкажіть місто')).not.toBeInTheDocument();
    expect(onSave).toHaveBeenCalledOnce();
  });

  it('«Скасувати» викликає onCancel', async () => {
    const { onCancel, onSave, user } = setup(filled);
    await user.click(screen.getByRole('button', { name: 'Скасувати' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });
});
