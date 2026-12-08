import { describe, expect, it } from 'vitest';
import { formatCompact, formatNumber, formatPercent } from '../formatters.js';

describe('formatNumber', () => {
  it('floors fractional scores by default', () => {
    expect(formatNumber(85.9)).toBe('85');
    expect(formatNumber(99.99)).toBe('99');
  });

  it('returns -- for nullish or NaN', () => {
    expect(formatNumber(null)).toBe('--');
    expect(formatNumber(undefined)).toBe('--');
    expect(formatNumber(Number.NaN)).toBe('--');
  });

  it('appends suffix for percent helper', () => {
    expect(formatPercent(72.8)).toBe('72%');
  });
});

describe('formatCompact', () => {
  it('truncates thousands and never rounds up to the next unit', () => {
    expect(formatCompact(999)).toBe('999');
    expect(formatCompact(1000)).toBe('1K');
    expect(formatCompact(999_999)).toBe('999.9K');
    expect(formatCompact(1_000_000)).toBe('1M');
    expect(formatCompact(999_999_999)).toBe('999.9M');
  });

  it('returns an em dash for empty values', () => {
    expect(formatCompact(null)).toBe('—');
    expect(formatCompact(undefined)).toBe('—');
  });
});
