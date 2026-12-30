import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';
import { deadlineInfo, initialsOf } from './status';

describe('toCsv', () => {
  it('quotes commas, quotes and new lines', () => {
    expect(toCsv([{ a: 'x, "y"' }], [['A', (r) => r.a]])).toBe('A\r\n"x, ""y"""');
  });
  it('neutralises spreadsheet formulas but keeps negative numbers', () => {
    expect(toCsv([{ a: '=1+1', b: -2 }], [['A', (r) => r.a], ['B', (r) => r.b]])).toBe("A,B\r\n'=1+1,-2");
  });
});

describe('deadlineInfo', () => {
  const now = new Date(2026, 0, 10, 12);
  const at = (day: number, hour = 23) => new Date(2026, 0, day, hour).toISOString();
  it('handles closed, today, tomorrow and later', () => {
    expect(deadlineInfo(at(10, 9), now).closed).toBe(true);
    expect(deadlineInfo(at(10), now).label).toBe('Closes today');
    expect(deadlineInfo(at(11, 1), now).label).toBe('Closes tomorrow');
    expect(deadlineInfo(at(13), now)).toMatchObject({ label: '3 days left', urgent: true });
    expect(deadlineInfo(at(20), now).urgent).toBe(false);
  });
});

it('builds initials safely', () => {
  expect(initialsOf('Aarav  Sharma')).toBe('AS');
  expect(initialsOf(null)).toBe('ST');
});
