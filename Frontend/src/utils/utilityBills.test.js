import { previousMonth, shortResult, utilityBillResult } from './utilityBills';

const vi = (viText) => viText;
const en = (viText, enText) => enText;

const alreadyBilled = {
  apartmentNumber: '0601',
  billType: 'ELECTRICITY',
  reason: 'ALREADY_BILLED',
  existingBillId: 15,
  existingDescription: 'Tiền điện tháng 11/2026 căn 0601 (120 kWh)',
};

test('bills made this month are for the previous month', () => {
  expect(previousMonth('2026-12-24')).toBe('2026-11');
  expect(previousMonth('2026-10-01')).toBe('2026-09');
  expect(previousMonth('2027-01-02')).toBe('2026-12');
});

test('nothing created is an error with the reason, never a success', () => {
  const result = utilityBillResult({ billsCount: 0, usagePeriod: '2026-11', skipped: [alreadyBilled] }, vi);
  expect(result.status).toBe('error');
  expect(result.title).toBe('Không tạo được');
  expect(result.reasons).toEqual([
    'Căn 0601: Tiền điện tháng 11/2026 đã có (khoản thu số 15: Tiền điện tháng 11/2026 căn 0601 (120 kWh))',
  ]);
});

test('partly created is a warning that lists what was left out', () => {
  const result = utilityBillResult({
    billsCount: 2,
    usagePeriod: '2026-11',
    skipped: [alreadyBilled, { apartmentNumber: '1101', billType: 'WATER', reason: 'NO_PRICE' }],
  }, vi);
  expect(result.status).toBe('warning');
  expect(result.summary).toBe('Đã tạo 2 khoản thu điện nước tháng 11/2026. 2 khoản không được tạo:');
  expect(result.reasons[1]).toBe('Căn 1101: Tiền nước bằng 0đ, kiểm tra lại đơn giá');
});

test('everything created is a success, also in English', () => {
  const data = { billsCount: 2, usagePeriod: '2026-11', skipped: [] };
  expect(utilityBillResult(data, vi)).toMatchObject({ status: 'success', summary: 'Đã tạo 2 khoản thu điện nước tháng 11/2026.' });
  expect(utilityBillResult(data, en).summary).toBe('Created 2 utility bills for 11/2026.');
});

test('the short message keeps the reasons, at most three', () => {
  expect(shortResult({ summary: 'Đã tạo 1 khoản.', reasons: [] })).toBe('Đã tạo 1 khoản.');
  expect(shortResult({ summary: 'Không tạo được.', reasons: ['a', 'b', 'c', 'd'] })).toBe('Không tạo được. a; b; c…');
});
