import { dateKey, groupUnpaidByDueDate, paymentStatus, withStatus } from './dueDates';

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

test('a bill paid after its due date is shown as paid late', () => {
  const tr = (vi) => vi;
  const overdue = { status: 'UNPAID', overdueDays: 12, paidLate: false };
  expect(paymentStatus(overdue, tr).text).toBe('Quá hạn 12 ngày');
  expect(paymentStatus(withStatus(overdue, 'PAID'), tr).text).toBe('Thanh toán quá hạn');
  expect(paymentStatus({ status: 'UNPAID', overdueDays: 0 }, tr).text).toBe('Chưa thanh toán');
  expect(paymentStatus(withStatus({ status: 'UNPAID', overdueDays: 0 }, 'PAID'), tr).text).toBe('Đã thanh toán');
});
