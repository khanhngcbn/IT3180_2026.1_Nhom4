import { ageOn, filterResidents, residentStatusLabel } from './residents';

const tr = (vi) => vi;

test('age counts whole years up to the given day', () => {
  expect(ageOn('1990-12-24', '2026-12-23')).toBe(35);
  expect(ageOn('1990-12-23', '2026-12-23')).toBe(36);
  expect(ageOn(null, '2026-12-23')).toBeNull();
});

test('filter matches names without diacritics, by status and apartment', () => {
  const list = [
    { fullName: 'Trần Thị Bình', apartmentNumber: 'A0012', status: 'THUONGTRU' },
    { fullName: 'Đỗ Văn Đạt', apartmentNumber: 'A0020', status: 'TAMTRU' },
  ];
  expect(filterResidents(list, { query: 'binh' })).toHaveLength(1);
  expect(filterResidents(list, { query: 'do van dat' })[0].apartmentNumber).toBe('A0020');
  expect(filterResidents(list, { status: 'TAMTRU' })).toHaveLength(1);
  expect(filterResidents(list, { apartment: 'A0012' })[0].fullName).toBe('Trần Thị Bình');
  expect(residentStatusLabel('TAMVANG', tr)).toBe('Tạm vắng');
});
