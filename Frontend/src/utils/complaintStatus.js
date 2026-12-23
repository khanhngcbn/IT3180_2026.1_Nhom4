/**
 * Trạng thái kế tiếp khi Ban quản lý bấm vào ô trạng thái của phản ánh:
 * chờ xử lý -> đang xử lý -> đã giải quyết; bấm lại vào phản ánh đã giải quyết hoặc đã từ chối thì mở lại.
 */
export const nextComplaintStatus = (status) =>
  ({
    PENDING: 'IN_PROGRESS',
    IN_PROGRESS: 'RESOLVED',
    RESOLVED: 'IN_PROGRESS',
    REJECTED: 'PENDING',
  }[status] || 'PENDING');

export const complaintStatusText = (status, tr) =>
  ({
    PENDING: tr('Chờ xử lý', 'Pending'),
    IN_PROGRESS: tr('Đang xử lý', 'In Progress'),
    RESOLVED: tr('Đã giải quyết', 'Resolved'),
    REJECTED: tr('Từ chối', 'Rejected'),
  }[status] || String(status));
