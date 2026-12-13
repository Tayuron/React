import { describe, it, expect } from 'vitest';
import { estimatePower, recommendedPsu, getIssues } from './compat';

const cpu = { socket: 'AM5', tdp: 65 };
const mb = { socket: 'AM5', ramType: 'DDR5', formFactor: 'ATX' };
const ram = { ramType: 'DDR5' };
const cooler = { sockets: ['AM5', 'AM4'], coolTdp: 150 };
const pcCase = { formFactors: ['ATX', 'mATX'] };
const gpu = { tdp: 200 };

describe('estimatePower', () => {
  it('повертає 0, якщо немає ні CPU, ні GPU', () => {
    expect(estimatePower({})).toBe(0);
    expect(estimatePower({ ram })).toBe(0);
  });

  it('додає 100 Вт запасу до TDP процесора й відеокарти', () => {
    expect(estimatePower({ cpu, gpu })).toBe(365);
  });

  it('враховує лише наявний компонент', () => {
    expect(estimatePower({ cpu })).toBe(165);
    expect(estimatePower({ gpu })).toBe(300);
  });
});

describe('recommendedPsu', () => {
  it('додає 30% і округлює вгору до 50 Вт', () => {
    expect(recommendedPsu(365)).toBe(500); // 474.5 → 500
    expect(recommendedPsu(100)).toBe(150); // 130 → 150
    expect(recommendedPsu(500)).toBe(650); // 650 точно
  });
});

describe('getIssues', () => {
  it('для порожньої збірки та сумісних компонентів проблем немає', () => {
    expect(getIssues({})).toEqual([]);
    expect(getIssues({ cpu, motherboard: mb, ram, cooler, case: pcCase })).toEqual([]);
  });

  it('знаходить несумісність сокета процесора і плати', () => {
    const issues = getIssues({ cpu, motherboard: { ...mb, socket: 'AM4' } });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ severity: 'error', categories: ['cpu', 'motherboard'] });
    expect(issues[0].message).toContain('AM5');
    expect(issues[0].message).toContain('AM4');
  });

  it('знаходить несумісність типу пам’яті', () => {
    const issues = getIssues({ ram: { ramType: 'DDR4' }, motherboard: mb });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ severity: 'error', categories: ['ram', 'motherboard'] });
  });

  it('перевіряє сокет кулера за процесором', () => {
    const issues = getIssues({ cpu, cooler: { ...cooler, sockets: ['LGA1700'] } });
    expect(issues).toEqual([
      expect.objectContaining({ severity: 'error', categories: ['cooler', 'cpu'] }),
    ]);
  });

  it('перевіряє сокет кулера за платою, якщо процесора немає', () => {
    const issues = getIssues({ motherboard: mb, cooler: { ...cooler, sockets: ['LGA1700'] } });
    expect(issues).toEqual([
      expect.objectContaining({ severity: 'error', categories: ['cooler', 'motherboard'] }),
    ]);
  });

  it('не перевіряє кулер без процесора і плати', () => {
    expect(getIssues({ cooler })).toEqual([]);
  });

  it('попереджає, якщо кулер слабший за процесор', () => {
    const issues = getIssues({ cpu, cooler: { ...cooler, coolTdp: 50 } });
    expect(issues).toEqual([
      expect.objectContaining({ severity: 'warning', categories: ['cooler', 'cpu'] }),
    ]);
    expect(issues[0].message).toContain('50');
  });

  it('перевіряє форм-фактор плати і корпусу', () => {
    const issues = getIssues({ motherboard: mb, case: { formFactors: ['mATX'] } });
    expect(issues).toEqual([
      expect.objectContaining({ severity: 'error', categories: ['case', 'motherboard'] }),
    ]);
  });

  it('попереджає, якщо блок живлення замалий', () => {
    const issues = getIssues({ cpu, gpu, psu: { watts: 400 } });
    expect(issues).toEqual([
      expect.objectContaining({ severity: 'warning', categories: ['psu', 'cpu', 'gpu'] }),
    ]);
    expect(issues[0].message).toContain('500');
  });

  it('не попереджає, якщо потужності БЖ вистачає', () => {
    expect(getIssues({ cpu, gpu, psu: { watts: 500 } })).toEqual([]);
  });

  it('не оцінює БЖ, якщо споживання невідоме', () => {
    expect(getIssues({ psu: { watts: 100 } })).toEqual([]);
  });

  it('збирає кілька проблем одразу', () => {
    const issues = getIssues({
      cpu,
      motherboard: { ...mb, socket: 'AM4', ramType: 'DDR4' },
      ram,
    });
    expect(issues.map((i) => i.categories)).toEqual([
      ['cpu', 'motherboard'],
      ['ram', 'motherboard'],
    ]);
  });
});
