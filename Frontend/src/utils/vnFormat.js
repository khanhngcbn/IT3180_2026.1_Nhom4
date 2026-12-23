// Định dạng hiển thị cho người dùng Việt Nam: ngày dd/MM/yyyy, giờ 24h, tiền 1.200.000.

export const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const vnClock = new Intl.DateTimeFormat('en-US', {
  timeZone: VN_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

// Một thời điểm (Date hoặc chuỗi có múi giờ) -> các phần ngày giờ theo giờ Việt Nam
const vnParts = (instant) => {
  const p = {};
  vnClock.formatToParts(instant).forEach(({ type, value }) => {
    p[type] = value;
  });
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute };
};

const toParts = (value) => {
  if (value === null || value === undefined || value === '') return null;
  // Chuỗi không kèm múi giờ từ backend đã là giờ Việt Nam: giữ nguyên, không quy đổi theo giờ của máy
  const iso = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/);
  if (iso) {
    const [, year, month, day, hour = '00', minute = '00'] = iso;
    return { year, month, day, hour, minute };
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : vnParts(date);
};

/** Ngày hôm nay theo giờ Việt Nam, dạng yyyy-MM-dd (dùng cho ô chọn ngày). */
export const todayVn = () => {
  const p = vnParts(new Date());
  return `${p.year}-${p.month}-${p.day}`;
};

/** 2026-12-31 -> 31/12/2026 */
export const formatDate = (value) => {
  const p = toParts(value);
  if (!p) return value ?? '';
  return `${p.day}/${p.month}/${p.year}`;
};

/** 2026-12-21T13:28:49 -> 21/12/2026 13:28 */
export const formatDateTime = (value) => {
  const p = toParts(value);
  if (!p) return value ?? '';
  return `${formatDate(value)} ${p.hour}:${p.minute}`;
};

/** 1200000 -> 1.200.000 */
export const formatMoney = (value) => {
  const n = Number(value);
  if (value === null || value === undefined || value === '' || Number.isNaN(n)) return value ?? '';
  return Math.round(n).toLocaleString('vi-VN');
};
