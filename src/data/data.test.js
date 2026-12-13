import { describe, it, expect } from 'vitest';
import { formatPrice, products, ramOptions, hddOptions } from './products';
import { productImage } from './images';
import { componentItems, peripheralItems, crypto } from './parts';
import { configCategories } from './configurator';

describe('data/products', () => {
  it('formatPrice форматує ціну за українською локаллю з «грн»', () => {
    const s = formatPrice(35999);
    expect(s.endsWith(' грн')).toBe(true);
    expect(s.replace(/\D/g, '')).toBe('35999');
    expect(formatPrice(0)).toBe('0 грн');
  });

  it('кожна збірка має обовʼязкові поля з унікальним id', () => {
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    products.forEach((p) => {
      expect(p.price).toBeGreaterThan(0);
      expect(p.card.length).toBeGreaterThan(0);
      expect(p.specs.length).toBeGreaterThan(0);
    });
  });

  it('перша опція ОЗП та HDD безкоштовна', () => {
    expect(ramOptions[0].price).toBe(0);
    expect(hddOptions[0].price).toBe(0);
  });
});

describe('data/images', () => {
  it('productImage будує шлях до webp у public/images/products', () => {
    expect(productImage('c1')).toBe('/images/products/c1.webp');
  });
});

describe('data/parts', () => {
  it('комплектуючі та периферія мають image і kind', () => {
    [...componentItems, ...peripheralItems].forEach((i) => {
      expect(i.image).toBe(`/images/products/${i.id}.webp`);
      expect(i.kind).toBeTruthy();
    });
  });

  it('id товарів унікальні', () => {
    const all = [...componentItems, ...peripheralItems].map((i) => i.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it('реквізити містять адреси для кожної мережі', () => {
    expect(crypto.length).toBeGreaterThan(0);
    crypto.forEach((c) => expect(c.addr).toBeTruthy());
  });
});

describe('data/configurator', () => {
  it('має категорії з опціями та унікальними id', () => {
    const ids = configCategories.flatMap((c) => c.options.map((o) => o.id));
    expect(configCategories.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    configCategories.forEach((c) => expect(c.options.length).toBeGreaterThan(0));
  });
});
