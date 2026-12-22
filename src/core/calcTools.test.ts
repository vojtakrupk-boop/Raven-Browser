import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  convertUnitValue,
  calculateDiscount,
  calculateVat,
  calculateMonthlyLoanPayment,
  factorial,
  formatCalcNumber,
} from './calcTools.ts';

describe('calcTools', () => {
  it('converts units accurately across length, weight, temperature, and data', () => {
    const kmToM = convertUnitValue('length', 2.5, 'km', 'm');
    assert.equal(kmToM, 2500);

    const cToF = convertUnitValue('temp', 100, 'c', 'f');
    assert.ok(cToF !== null && Math.abs(cToF - 212) < 1e-6);

    const fToC = convertUnitValue('temp', 32, 'f', 'c');
    assert.ok(fToC !== null && Math.abs(fToC) < 1e-6);

    const kgToLb = convertUnitValue('weight', 1, 'kg', 'lb');
    assert.ok(kgToLb !== null && Math.abs(kgToLb - 2.20462262) < 1e-4);

    const gbToMb = convertUnitValue('data', 2, 'gb', 'mb');
    assert.equal(gbToMb, 2048);

    assert.equal(convertUnitValue('length', Number.NaN, 'm', 'km'), null);
    assert.equal(convertUnitValue('length', 1, 'invalid', 'km'), null);
  });

  it('calculates discounts and clamps percentages', () => {
    assert.deepEqual(calculateDiscount(1000, 20), { savings: 200, finalPrice: 800 });
    assert.deepEqual(calculateDiscount(500, 150), { savings: 500, finalPrice: 0 });
    assert.deepEqual(calculateDiscount(-100, 10), { savings: 0, finalPrice: 0 });
  });

  it('adds and removes Czech VAT accurately', () => {
    const added = calculateVat(1000, 21, 'add');
    assert.equal(added.net, 1000);
    assert.equal(added.vat, 210);
    assert.equal(added.gross, 1210);

    const removed = calculateVat(1210, 21, 'remove');
    assert.ok(Math.abs(removed.net - 1000) < 1e-6);
    assert.ok(Math.abs(removed.vat - 210) < 1e-6);
    assert.equal(removed.gross, 1210);
  });

  it('calculates monthly loan payments for zero and positive rates', () => {
    const zeroRate = calculateMonthlyLoanPayment(120000, 0, 1);
    assert.equal(zeroRate.monthly, 10000);
    assert.equal(zeroRate.totalInterest, 0);

    const loan = calculateMonthlyLoanPayment(1000000, 5, 20);
    assert.ok(Math.abs(loan.monthly - 6599.56) < 0.05);
    assert.ok(loan.totalInterest > 500000);
  });

  it('computes factorials and formats numbers cleanly', () => {
    assert.equal(factorial(0), 1);
    assert.equal(factorial(5), 120);
    assert.equal(factorial(-1), null);
    assert.equal(factorial(1.5), null);
    assert.equal(factorial(171), null);

    assert.equal(formatCalcNumber(0), '0');
    assert.equal(formatCalcNumber(Number.POSITIVE_INFINITY), 'Chyba');
    assert.match(formatCalcNumber(1e15), /e\+15/);
  });
});
