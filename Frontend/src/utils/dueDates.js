// Gom các khoản thu chưa thanh toán theo hạn đóng để đánh dấu trên lịch.

/** Date (giờ máy) -> "yyyy-MM-dd", cùng dạng với dueDate từ backend. */
export const dateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** { "2026-12-31": [bill, ...] } chỉ gồm khoản chưa thanh toán có hạn đóng. */
export const groupUnpaidByDueDate = (bills) => {
  const map = {};
  (Array.isArray(bills) ? bills : []).forEach((bill) => {
    if (!bill || bill.status === 'PAID' || !bill.dueDate) return;
    const key = String(bill.dueDate).slice(0, 10);
    (map[key] = map[key] || []).push(bill);
  });
  return map;
};
