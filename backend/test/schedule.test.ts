import { describe, expect, it } from 'bun:test';
import { calculateNextRun } from '../src/schedule/schedule.service.js';

describe('calculateNextRun', () => {
  it('clamps monthly runs to the last day of a shorter month', () => {
    const result = calculateNextRun(new Date(2026, 0, 31, 12, 30, 45), 'monthly');

    expect(result).toEqual(new Date(2026, 1, 28, 12, 30, 45));
  });

  it('keeps February 29 in a leap year', () => {
    const result = calculateNextRun(new Date(2024, 0, 31, 12, 30, 45), 'monthly');

    expect(result).toEqual(new Date(2024, 1, 29, 12, 30, 45));
  });
});
