import {
  addDaysIso, bulkBillError, bulkBillPayload, bulkBillResult, bulkBillSummary, feeDescription, nextMonth,
} from './bulkBills';

const vi = (text) => text;
const form = (over = {}) => ({
  fee: 'SERVICE', period: '2026-12', dueDate: '2027-01-02', otherName: '', otherAmount: '', includeVacant: false, ...over,
});

test('ngày và tháng chuyển đúng qua cuối năm', () => {
  expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01');
  expect(nextMonth('2026-12-23')).toBe('2027-01');
  expect(nextMonth('2026-09')).toBe('2026-10');
});

test('mô tả của phí theo diện tích lấy từ loại phí và tháng thu', () => {
  expect(feeDescription(form(), vi)).toBe('Phí dịch vụ tháng 12/2026');
  expect(feeDescription(form({ fee: 'MANAGEMENT', period: '' }), vi)).toBe('Phí quản lý');
});

test('báo lỗi khi thiếu mô tả, số tiền, tháng thu hoặc hạn không hợp lệ', () => {
  expect(bulkBillError(form({ fee: 'OTHER' }), vi)).toMatch(/nhập mô tả/);
  expect(bulkBillError(form({ fee: 'OTHER', otherName: 'Phí A', otherAmount: '0' }), vi)).toMatch(/lớn hơn 0/);
  expect(bulkBillError(form({ period: '' }), vi)).toMatch(/tháng thu/);
  expect(bulkBillError(form({ dueDate: '2026-12-23' }), vi, '2026-12-23')).toMatch(/ít nhất 1 ngày/);
  expect(bulkBillError(form({ dueDate: '' }), vi)).toBeNull();
  expect(bulkBillError(form(), vi, '2026-12-23')).toBeNull();
});

test('mỗi lần chỉ gửi một loại phí', () => {
  expect(bulkBillPayload(form({ otherName: 'Phí A', otherAmount: '5000' })))
    .toMatchObject({ fees: ['SERVICE'], period: '2026-12', otherName: null, otherAmount: null });
  expect(bulkBillPayload(form({ fee: 'OTHER', otherName: ' Phí A ', otherAmount: '5000' })))
    .toMatchObject({ fees: ['OTHER'], period: null, otherName: 'Phí A', otherAmount: 5000 });
});

test('dòng xem trước và thông báo nêu căn bị bỏ qua', () => {
  const skip = (n) => ({ apartmentNumber: `A${n}`, reason: 'ALREADY_BILLED', existingBillId: n });
  const plan = { bills: [{}, {}], totalAmount: 1950000, skipped: [skip(7), { apartmentNumber: 'A8', reason: 'NO_AREA' }] };
  expect(bulkBillSummary(plan, vi))
    .toBe('Sẽ tạo 2 khoản thu, tổng 1.950.000đ. Bỏ qua 2 căn: A7 (đã có khoản thu số 7), A8 (chưa có diện tích).');
  expect(bulkBillSummary({ ...plan, skipped: [1, 2, 3, 4, 5, 6, 7].map(skip) }, vi)).toMatch(/A5 \(đã có khoản thu số 5\) và 2 căn khác\.$/);
  expect(bulkBillResult(plan, vi).status).toBe('warning');
  expect(bulkBillResult({ ...plan, skipped: [] }, vi).status).toBe('success');
  expect(bulkBillResult({ ...plan, bills: [] }, vi).status).toBe('error');
});
