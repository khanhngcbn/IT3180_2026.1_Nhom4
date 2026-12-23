import {
  addDaysIso, bulkBillError, bulkBillPayload, bulkBillResult, nextMonth, rowsByApartment, skipReason,
} from './bulkBills';

const vi = (text) => text;
const form = (over = {}) => ({
  fees: ['SERVICE'], period: '2026-12', dueDate: '2027-01-02', otherName: '', otherAmount: '', includeVacant: false, ...over,
});

test('ngày và tháng chuyển đúng qua cuối năm', () => {
  expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01');
  expect(nextMonth('2026-12-23')).toBe('2027-01');
  expect(nextMonth('2026-09')).toBe('2026-10');
});

test('báo lỗi khi thiếu loại phí, tên, số tiền hoặc hạn không hợp lệ', () => {
  expect(bulkBillError(form({ fees: [] }), vi)).toMatch(/ít nhất một loại phí/);
  expect(bulkBillError(form({ fees: ['OTHER'] }), vi)).toMatch(/tên phí khác/);
  expect(bulkBillError(form({ fees: ['OTHER'], otherName: 'Phí A', otherAmount: '0' }), vi)).toMatch(/lớn hơn 0/);
  expect(bulkBillError(form({ dueDate: '2026-12-23' }), vi, '2026-12-23')).toMatch(/ít nhất 1 ngày/);
  expect(bulkBillError(form({ dueDate: '' }), vi)).toBeNull();
  expect(bulkBillError(form(), vi, '2026-12-23')).toBeNull();
});

test('chỉ gửi tên và số tiền phí khác khi có chọn phí khác', () => {
  expect(bulkBillPayload(form({ otherName: 'Phí A', otherAmount: '5000' }))).toMatchObject({ otherName: null, otherAmount: null });
  expect(bulkBillPayload(form({ fees: ['OTHER'], otherName: ' Phí A ', otherAmount: '5000' })))
    .toMatchObject({ otherName: 'Phí A', otherAmount: 5000 });
});

test('gộp các khoản theo căn hộ và nêu lý do bỏ qua', () => {
  const plan = {
    bills: [
      { apartmentNumber: 'A0023', area: 50, fee: 'SERVICE', amount: 750000 },
      { apartmentNumber: 'A0012', area: 80, fee: 'SERVICE', amount: 1200000 },
      { apartmentNumber: 'A0012', area: 80, fee: 'MANAGEMENT', amount: 560000 },
    ],
    skipped: [{ apartmentNumber: 'A0023', fee: 'MANAGEMENT', reason: 'ALREADY_BILLED', existingBillId: 7, existingDescription: 'Phí quản lý' }],
  };
  const rows = rowsByApartment(plan);
  expect(rows.map((r) => [r.apartmentNumber, r.total])).toEqual([['A0012', 1760000], ['A0023', 750000]]);
  expect(skipReason(rows[1].skipped.MANAGEMENT, vi)).toBe('Đã có khoản thu số 7: Phí quản lý');
  expect(bulkBillResult(plan, vi)).toMatchObject({ status: 'warning', summary: expect.stringContaining('3 khoản thu cho 2 căn hộ') });
  expect(bulkBillResult({ bills: [], skipped: plan.skipped }, vi).status).toBe('error');
  expect(bulkBillResult({ ...plan, skipped: [] }, vi).status).toBe('success');
});
