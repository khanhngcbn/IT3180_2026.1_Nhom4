import { dateKey, groupUnpaidByDueDate } from './dueDates';

test('only unpaid bills with a due date are marked, grouped by day', () => {
  const map = groupUnpaidByDueDate([
    { id: 1, status: 'UNPAID', dueDate: '2026-12-31' },
    { id: 2, status: 'UNPAID', dueDate: '2026-12-31' },
    { id: 3, status: 'PAID', dueDate: '2026-12-31' },
    { id: 4, status: 'UNPAID', dueDate: null },
    { id: 5, status: 'UNPAID', dueDate: '2027-01-05' },
  ]);
  expect(Object.keys(map).sort()).toEqual(['2026-12-31', '2027-01-05']);
  expect(map['2026-12-31'].map((b) => b.id)).toEqual([1, 2]);
});

test('dateKey matches the backend date format', () => {
  expect(dateKey(new Date(2027, 0, 5))).toBe('2027-01-05');
});
