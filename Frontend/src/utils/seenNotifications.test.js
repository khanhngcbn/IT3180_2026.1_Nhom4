import { loadSeen, pickNewUnread, saveSeen } from './seenNotifications';

beforeEach(() => localStorage.clear());

test('switching pages does not report the same unread notifications again', () => {
  const unread = [{ id: 1 }, { id: 2 }];
  const first = pickNewUnread(unread, loadSeen('cudan01'));
  expect(first.firstLoad).toBe(true);
  saveSeen('cudan01', first.seen);

  // Trang khác tạo lại thanh điều hướng: cùng danh sách, không có gì mới
  expect(pickNewUnread(unread, loadSeen('cudan01')).fresh).toEqual([]);

  // Có thông báo thật sự mới
  const later = pickNewUnread([{ id: 3 }, ...unread], loadSeen('cudan01'));
  expect(later.fresh.map((n) => n.id)).toEqual([3]);
});

test('each account keeps its own list', () => {
  saveSeen('cudan01', new Set([1]));
  expect(loadSeen('admin')).toBeNull();
});
