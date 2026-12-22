export type UnitCategory = 'length' | 'weight' | 'temp' | 'speed' | 'data' | 'time' | 'area' | 'volume';

export interface UnitDefinition {
  id: string;
  label: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

export const UNIT_CATEGORIES: Record<UnitCategory, { label: string; units: UnitDefinition[] }> = {
  length: {
    label: 'Délka',
    units: [
      { id: 'mm', label: 'mm', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'cm', label: 'cm', toBase: (v) => v / 100, fromBase: (v) => v * 100 },
      { id: 'm', label: 'm', toBase: (v) => v, fromBase: (v) => v },
      { id: 'km', label: 'km', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'in', label: 'palec (in)', toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
      { id: 'ft', label: 'stopa (ft)', toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      { id: 'mi', label: 'míle (mi)', toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 },
    ],
  },
  weight: {
    label: 'Hmotnost',
    units: [
      { id: 'g', label: 'g', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'kg', label: 'kg', toBase: (v) => v, fromBase: (v) => v },
      { id: 't', label: 'tuna (t)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'oz', label: 'unce (oz)', toBase: (v) => v * 0.028349523125, fromBase: (v) => v / 0.028349523125 },
      { id: 'lb', label: 'libra (lb)', toBase: (v) => v * 0.45359237, fromBase: (v) => v / 0.45359237 },
    ],
  },
  temp: {
    label: 'Teplota',
    units: [
      { id: 'c', label: '°C', toBase: (v) => v, fromBase: (v) => v },
      { id: 'f', label: '°F', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { id: 'k', label: 'K', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  speed: {
    label: 'Rychlost',
    units: [
      { id: 'ms', label: 'm/s', toBase: (v) => v, fromBase: (v) => v },
      { id: 'kmh', label: 'km/h', toBase: (v) => v / 3.6, fromBase: (v) => v * 3.6 },
      { id: 'mph', label: 'mph', toBase: (v) => v * 0.44704, fromBase: (v) => v / 0.44704 },
      { id: 'kt', label: 'uzly (kn)', toBase: (v) => v * 0.514444, fromBase: (v) => v / 0.514444 },
    ],
  },
  data: {
    label: 'Data',
    units: [
      { id: 'b', label: 'B', toBase: (v) => v, fromBase: (v) => v },
      { id: 'kb', label: 'KB', toBase: (v) => v * 1024, fromBase: (v) => v / 1024 },
      { id: 'mb', label: 'MB', toBase: (v) => v * 1024 ** 2, fromBase: (v) => v / 1024 ** 2 },
      { id: 'gb', label: 'GB', toBase: (v) => v * 1024 ** 3, fromBase: (v) => v / 1024 ** 3 },
      { id: 'tb', label: 'TB', toBase: (v) => v * 1024 ** 4, fromBase: (v) => v / 1024 ** 4 },
    ],
  },
  time: {
    label: 'Čas',
    units: [
      { id: 's', label: 's', toBase: (v) => v, fromBase: (v) => v },
      { id: 'min', label: 'min', toBase: (v) => v * 60, fromBase: (v) => v / 60 },
      { id: 'h', label: 'h', toBase: (v) => v * 3600, fromBase: (v) => v / 3600 },
      { id: 'd', label: 'dny', toBase: (v) => v * 86400, fromBase: (v) => v / 86400 },
    ],
  },
  area: {
    label: 'Plocha',
    units: [
      { id: 'm2', label: 'm²', toBase: (v) => v, fromBase: (v) => v },
      { id: 'ar', label: 'ar', toBase: (v) => v * 100, fromBase: (v) => v / 100 },
      { id: 'ha', label: 'ha', toBase: (v) => v * 10000, fromBase: (v) => v / 10000 },
      { id: 'km2', label: 'km²', toBase: (v) => v * 1_000_000, fromBase: (v) => v / 1_000_000 },
    ],
  },
  volume: {
    label: 'Objem',
    units: [
      { id: 'ml', label: 'ml', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'dl', label: 'dl', toBase: (v) => v / 10, fromBase: (v) => v * 10 },
      { id: 'l', label: 'l', toBase: (v) => v, fromBase: (v) => v },
      { id: 'm3', label: 'm³', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    ],
  },
};

export function convertUnitValue(
  category: UnitCategory,
  value: number,
  fromId: string,
  toId: string
): number | null {
  if (!Number.isFinite(value)) return null;
  const group = UNIT_CATEGORIES[category];
  if (!group) return null;
  const from = group.units.find((u) => u.id === fromId);
  const to = group.units.find((u) => u.id === toId);
  if (!from || !to) return null;
  return to.fromBase(from.toBase(value));
}

export function calculateDiscount(price: number, percent: number): { savings: number; finalPrice: number } {
  const safePrice = Math.max(0, Number.isFinite(price) ? price : 0);
  const safePct = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  const savings = (safePrice * safePct) / 100;
  return { savings, finalPrice: safePrice - savings };
}

export function calculateVat(
  amount: number,
  vatPercent: number,
  mode: 'add' | 'remove'
): { net: number; vat: number; gross: number } {
  const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const rate = Math.max(0, Number.isFinite(vatPercent) ? vatPercent : 0) / 100;
  if (mode === 'add') {
    const vat = safeAmount * rate;
    return { net: safeAmount, vat, gross: safeAmount + vat };
  }
  const net = safeAmount / (1 + rate);
  return { net, vat: safeAmount - net, gross: safeAmount };
}

export function calculateMonthlyLoanPayment(
  principal: number,
  annualInterestPercent: number,
  years: number
): { monthly: number; totalPaid: number; totalInterest: number } {
  const p = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const n = Math.max(1, Math.round(Number.isFinite(years) ? years * 12 : 12));
  const monthlyRate = Math.max(0, Number.isFinite(annualInterestPercent) ? annualInterestPercent : 0) / 100 / 12;
  if (monthlyRate === 0) {
    const monthly = p / n;
    return { monthly, totalPaid: p, totalInterest: 0 };
  }
  const factor = (1 + monthlyRate) ** n;
  const monthly = (p * monthlyRate * factor) / (factor - 1);
  const totalPaid = monthly * n;
  return { monthly, totalPaid, totalInterest: totalPaid - p };
}

export function factorial(n: number): number | null {
  if (!Number.isInteger(n) || n < 0 || n > 170) return null;
  let res = 1;
  for (let i = 2; i <= n; i += 1) res *= i;
  return res;
}

export function formatCalcNumber(num: number): string {
  if (!Number.isFinite(num)) return 'Chyba';
  if (num === 0) return '0';
  if (Math.abs(num) >= 1e12 || Math.abs(num) < 1e-6) {
    return num.toExponential(6).replace('.', ',');
  }
  return Number(num.toPrecision(10)).toLocaleString('cs-CZ', { maximumFractionDigits: 8 });
}
