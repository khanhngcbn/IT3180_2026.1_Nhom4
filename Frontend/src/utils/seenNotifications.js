// Nhớ các thông báo đã hiện toast để chuyển trang hay mở lại tab không báo lại lần nữa.
const key = (user) => `bluemoon.seenNotifications.${user || 'guest'}`;
const MAX_IDS = 500;

export const loadSeen = (user) => {
  try {
    const raw = localStorage.getItem(key(user));
    return raw ? new Set(JSON.parse(raw)) : null;
  } catch (e) {
    return null;
  }
};

export const saveSeen = (user, ids) => {
  try {
    localStorage.setItem(key(user), JSON.stringify([...ids].slice(-MAX_IDS)));
  } catch (e) {
    // localStorage đầy hoặc bị chặn: chỉ mất khả năng nhớ, không ảnh hưởng thông báo
  }
};

/**
 * Trả về các thông báo chưa đọc chưa từng hiện toast, và tập id đã thấy mới.
 * Lần đầu (chưa lưu gì) coi như đã thấy hết để không báo dồn thông báo cũ.
 */
export const pickNewUnread = (unread, seen) => {
  const list = Array.isArray(unread) ? unread : [];
  if (!seen) {
    return { fresh: [], seen: new Set(list.map((n) => n.id)), firstLoad: true };
  }
  const fresh = list.filter((n) => !seen.has(n.id));
  const next = new Set(seen);
  fresh.forEach((n) => next.add(n.id));
  return { fresh, seen: next, firstLoad: false };
};
