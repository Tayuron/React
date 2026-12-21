// Ціни форматуються через toLocaleString('uk-UA') — розділювач тисяч може бути
// звичайним, нерозривним або вузьким пробілом, тому порівнюємо через регулярку.
export const priceRe = (n) =>
  new RegExp(String(n).replace(/(\d)(?=(\d{3})+$)/g, '$1[\\s\\u00a0\\u202f]?') + '\\s*грн');

export const USER = {
  name: 'Тарас Шевченко',
  get email() {
    return `taras.${globalThis.__testStamp}@example.com`;
  },
  password: 'Passw0rd!123',
};

export const DELIVERY = {
  name: 'Тарас Шевченко',
  phone: '+380501234567',
  city: 'Київ',
  address: 'Відділення № 25',
};
