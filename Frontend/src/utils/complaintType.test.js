import { complaintTypeLabel } from './complaintType';

const vi = (v) => v;
const en = (v, e) => e;

test('complaint types are shown in the chosen language', () => {
  expect(complaintTypeLabel('Noise-Order', vi)).toBe('Tiếng ồn - Trật tự');
  expect(complaintTypeLabel('Technical', vi)).toBe('Kỹ thuật');
  expect(complaintTypeLabel('Technical', en)).toBe('Technical');
  expect(complaintTypeLabel('Something else', vi)).toBe('Something else');
});
