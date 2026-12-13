import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFilters } from './useFilters';

const items = [
  { id: 1, name: 'Alpha PC', info: 'швидкий', price: 100, cpu: 'AMD', gpu: 'RTX' },
  {
    id: 2,
    name: 'Beta PC',
    card: ['CPU: Intel', 'GPU: Arc'],
    price: 200,
    cpu: 'Intel',
    gpu: 'Arc',
  },
  { id: 3, name: 'Gamma', price: 300, cpu: 'AMD', gpu: 'Arc' },
];
const fields = [
  { key: 'cpu', title: 'Процесор' },
  { key: 'gpu', title: 'Відеокарта' },
];
const ids = (r) => r.current.filtered.map((i) => i.id);

describe('useFilters', () => {
  it('спочатку повертає всі товари без активних фільтрів', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    expect(ids(result)).toEqual([1, 2, 3]);
    expect(result.current.isActive).toBe(false);
    expect(result.current.state).toEqual({ query: '', min: '', max: '', selected: {} });
  });

  it('будує групи з кількістю товарів по кожному значенню', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    expect(result.current.groups[0]).toMatchObject({
      key: 'cpu',
      title: 'Процесор',
      options: [
        { value: 'AMD', count: 2 },
        { value: 'Intel', count: 1 },
      ],
    });
    expect(result.current.groups[1].options.map((o) => o.value)).toEqual(['RTX', 'Arc']);
  });

  it('шукає за назвою без урахування регістру та пробілів', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    act(() => result.current.setQuery('  BETA '));
    expect(ids(result)).toEqual([2]);
    expect(result.current.isActive).toBe(true);
  });

  it('шукає також за info та рядками card', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    act(() => result.current.setQuery('швидкий'));
    expect(ids(result)).toEqual([1]);
    act(() => result.current.setQuery('gpu: arc'));
    expect(ids(result)).toEqual([2]);
  });

  it('фільтрує за мінімальною і максимальною ціною', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    act(() => result.current.setMin('150'));
    expect(ids(result)).toEqual([2, 3]);
    act(() => result.current.setMax('250'));
    expect(ids(result)).toEqual([2]);
    expect(result.current.isActive).toBe(true);
  });

  it('toggle додає й знімає значення групи', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    act(() => result.current.toggle('cpu', 'AMD'));
    expect(ids(result)).toEqual([1, 3]);
    act(() => result.current.toggle('gpu', 'Arc'));
    expect(ids(result)).toEqual([3]);
    act(() => result.current.toggle('cpu', 'Intel'));
    expect(ids(result)).toEqual([2, 3]);
    act(() => result.current.toggle('cpu', 'AMD'));
    act(() => result.current.toggle('cpu', 'Intel'));
    expect(ids(result)).toEqual([2, 3]);
    expect(result.current.state.selected.cpu).toEqual([]);
  });

  it('isActive = false, коли всі вибрані значення знято', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    act(() => result.current.toggle('cpu', 'AMD'));
    expect(result.current.isActive).toBe(true);
    act(() => result.current.toggle('cpu', 'AMD'));
    expect(result.current.isActive).toBe(false);
  });

  it('reset скидає всі фільтри', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    act(() => {
      result.current.setQuery('beta');
      result.current.setMin('1');
      result.current.setMax('999');
      result.current.toggle('cpu', 'Intel');
    });
    expect(result.current.isActive).toBe(true);
    act(() => result.current.reset());
    expect(ids(result)).toEqual([1, 2, 3]);
    expect(result.current.isActive).toBe(false);
  });

  it('повертає порожній результат, якщо нічого не підходить', () => {
    const { result } = renderHook(() => useFilters(items, fields));
    act(() => result.current.setQuery('nothing-like-this'));
    expect(ids(result)).toEqual([]);
  });
});
