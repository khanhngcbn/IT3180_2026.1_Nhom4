import { formatDate, formatDateTime, formatMoney, todayVn } from './vnFormat';

describe('vnFormat', () => {
  test('formats dates as dd/MM/yyyy without shifting the day', () => {
    expect(formatDate('2026-12-31')).toBe('31/12/2026');
    expect(formatDate('2026-01-05')).toBe('05/01/2026');
    expect(formatDate(null)).toBe('');
  });

  test('formats date-times with a 24h clock', () => {
    expect(formatDateTime('2026-12-21T13:28:49')).toBe('21/12/2026 13:28');
    expect(formatDateTime('2026-12-21T13:28:49.123456')).toBe('21/12/2026 13:28');
  });

  test('shows instants on the Vietnamese clock', () => {
    expect(formatDateTime('2026-12-21T17:30:00Z')).toBe('22/12/2026 00:30');
    expect(formatDate(new Date('2026-12-31T17:00:00Z'))).toBe('01/01/2027');
  });

  test('today follows the Vietnamese date, not the UTC date', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-21T18:00:00Z'));
    expect(todayVn()).toBe('2026-12-22');
    jest.useRealTimers();
  });

  test('formats money with dots and no decimals', () => {
    expect(formatMoney(2400000)).toBe('2.400.000');
    expect(formatMoney(567000.4)).toBe('567.000');
  });
});
