import { ageOn, birthDateError, filterResidents, genderValue, residentStatusLabel } from './residents';

const tr = (vi) => vi;

test('age counts whole years up to the given day', () => {
  expect(ageOn('1990-12-24', '2026-12-23')).toBe(35);
  expect(ageOn('1990-12-23', '2026-12-23')).toBe(36);
  expect(ageOn(null, '2026-12-23')).toBeNull();
});

test('birth date must be given, not in the future and at most 120 years ago', () => {
  expect(birthDateError('', '2026-12-23')).toBe('missing');
  expect(birthDateError('2026-12-24', '2026-12-23')).toBe('future');
  expect(birthDateError('1900-01-01', '2026-12-23')).toBe('tooOld');
  expect(birthDateError('2007-05-20', '2026-12-23')).toBeNull();
});

test('old gender values are shown in Vietnamese', () => {
  expect(genderValue('male')).toBe('Nam');
  expect(genderValue('Nữ')).toBe('Nữ');
  expect(genderValue(null)).toBe('');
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
  expect(filterResidents([{ ...list[0], gender: 'Nữ' }, { ...list[1], gender: 'Nam' }], { gender: 'Nam' })).toHaveLength(1);
  expect(filterResidents([{ ...list[0], apartmentNumbers: ['A0012', 'A0013'] }], { apartment: 'A0013' })).toHaveLength(1);
  expect(residentStatusLabel('TAMVANG', tr)).toBe('Tạm vắng');
});
