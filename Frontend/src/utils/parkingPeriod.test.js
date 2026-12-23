import { parkingEndDate } from './parkingPeriod';

test('mỗi tháng gửi xe là 30 ngày để phí đúng bằng số tháng đã chọn', () => {
  expect(parkingEndDate('2026-12-23', 1)).toBe('2027-01-22');
  expect(parkingEndDate('2026-12-23', '3')).toBe('2027-03-23');
  expect(parkingEndDate('2028-02-01', 1)).toBe('2028-03-02');
});

test('chưa có ngày bắt đầu thì chưa có ngày kết thúc', () => {
  expect(parkingEndDate('', 2)).toBe('');
});
