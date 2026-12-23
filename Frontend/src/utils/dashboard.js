// Các phép tính hiển thị cho dashboard Ban quản lý.

/** 22_100_000 -> "22,1"; dùng kèm đơn vị "triệu". */
export const toMillions = (amount) => {
  const m = (Number(amount) || 0) / 1_000_000;
  const digits = m >= 100 ? 0 : 1;
  return m.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: digits });
};

/** 0.629 -> "62,9%"; null khi tháng chưa có khoản thu. */
export const formatRate = (rate) =>
  rate == null ? null : `${(rate * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;

/** "2026-12" -> "12/2026" */
export const monthLabel = (ym) => {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  return `${m}/${y}`;
};

/** Lọc phản ánh theo tab: mới nhất (tất cả), chưa xử lý (chờ + đang xử lý), đã hoàn thành. */
export const complaintsForTab = (complaints, tab, limit = 6) => {
  const list = Array.isArray(complaints) ? complaints : [];
  const picked =
    tab === 'open'
      ? list.filter((c) => c.status === 'PENDING' || c.status === 'IN_PROGRESS')
      : tab === 'done'
        ? list.filter((c) => c.status === 'RESOLVED' || c.status === 'REJECTED')
        : list;
  return picked.slice(0, limit);
};

export const complaintStatusView = (status, tr) =>
  ({
    PENDING: { label: tr('Mới', 'New'), color: 'orange' },
    IN_PROGRESS: { label: tr('Đang xử lý', 'In progress'), color: 'yellow' },
    RESOLVED: { label: tr('Đã giải quyết', 'Resolved'), color: 'green' },
    REJECTED: { label: tr('Từ chối', 'Rejected'), color: 'gray' },
  }[status] || { label: status || '—', color: 'gray' });

/** Thông báo có nội dung bảo trì / sửa chữa được xếp vào "Lịch bảo trì". */
export const isMaintenance = (message) => /bảo trì|bảo dưỡng|sửa chữa|cắt điện|cắt nước|pccc/i.test(message || '');
