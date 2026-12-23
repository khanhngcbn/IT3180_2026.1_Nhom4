import { complaintsForTab, formatRate, isMaintenance, monthLabel, toMillions } from './dashboard';

test('money is shown in millions and the rate as a percentage', () => {
  expect(toMillions(22_100_000)).toBe('22,1');
  expect(toMillions(0)).toBe('0');
  expect(formatRate(0.629)).toBe('62,9%');
  expect(formatRate(null)).toBeNull();
  expect(monthLabel('2026-07')).toBe('07/2026');
});

test('complaint tabs split open and finished requests', () => {
  const list = [
    { id: 1, status: 'PENDING' },
    { id: 2, status: 'RESOLVED' },
    { id: 3, status: 'IN_PROGRESS' },
    { id: 4, status: 'REJECTED' },
  ];
  expect(complaintsForTab(list, 'latest').map((c) => c.id)).toEqual([1, 2, 3, 4]);
  expect(complaintsForTab(list, 'open').map((c) => c.id)).toEqual([1, 3]);
  expect(complaintsForTab(list, 'done').map((c) => c.id)).toEqual([2, 4]);
  expect(complaintsForTab(list, 'latest', 2)).toHaveLength(2);
});

test('maintenance notices are recognised', () => {
  expect(isMaintenance('Lịch bảo trì định kỳ thang máy')).toBe(true);
  expect(isMaintenance('Thông báo thu phí tháng 12')).toBe(false);
});
