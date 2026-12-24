// Gom các khoản thu chưa thanh toán theo hạn đóng để đánh dấu trên lịch.

/** Date (giờ máy) -> "yyyy-MM-dd", cùng dạng với dueDate từ backend. */
export const dateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Trạng thái khoản thu hoặc hóa đơn: nộp sau hạn thì ghi "Thanh toán quá hạn",
 * chưa nộp mà đã qua hạn thì ghi số ngày quá hạn (backend tính sẵn overdueDays, paidLate).
 */
export const paymentStatus = (item, tr) => {
  if (item?.status === 'PAID') {
    return item.paidLate
      ? { text: tr('Thanh toán quá hạn', 'Paid late'), color: 'orange' }
      : { text: tr('Đã thanh toán', 'Paid'), color: 'green' };
  }
  if (item?.status === 'UNPAID') {
    return item.overdueDays > 0
      ? { text: tr(`Quá hạn ${item.overdueDays} ngày`, `Overdue by ${item.overdueDays} day(s)`), color: 'red' }
      : { text: tr('Chưa thanh toán', 'Unpaid'), color: 'red' };
  }
  return { text: item?.status || 'N/A', color: 'gray' };
};

/** Cập nhật dòng trên màn hình sau khi đổi trạng thái, không cần tải lại. */
export const withStatus = (item, status) => ({ ...item, status, paidLate: status === 'PAID' && item.overdueDays > 0 });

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
