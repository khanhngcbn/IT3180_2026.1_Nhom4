import { formatMoney } from './vnFormat';

/** '2026-12-23' + 1 -> '2026-12-24' (tính theo lịch, không lệch múi giờ) */
export const addDaysIso = (iso, days) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

/** '2026-12-23' hoặc '2026-12' -> '2027-01' */
export const nextMonth = (day) => {
  const [year, month] = day.split('-').map(Number);
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
};

export const feeLabel = (fee, tr) => ({
  SERVICE: tr('Phí dịch vụ', 'Service fee'),
  MANAGEMENT: tr('Phí quản lý', 'Management fee'),
  OTHER: tr('Phí khác', 'Other fee'),
}[fee] || fee);

/** Mô tả của phí tính theo diện tích, máy chủ thêm số căn hộ và cách tính. */
export const feeDescription = ({ fee, period }, tr) => {
  const [year, month] = (period || '').split('-');
  return month ? tr(`${feeLabel(fee, tr)} tháng ${month}/${year}`, `${feeLabel(fee, tr)} ${month}/${year}`) : feeLabel(fee, tr);
};

/** Lỗi nhập liệu đầu tiên, null nếu hợp lệ. Ô hạn thanh toán chỉ kiểm tra khi truyền today. */
export const bulkBillError = (form, tr, today) => {
  if (form.fee === 'OTHER') {
    if (!form.otherName.trim()) return tr('Vui lòng nhập mô tả', 'Enter a description');
    if (!(Number(form.otherAmount) >= 1)) return tr('Số tiền phải lớn hơn 0', 'The amount must be greater than 0');
  } else if (!form.period) {
    return tr('Vui lòng chọn tháng thu', 'Choose a billing month');
  }
  if (today) {
    if (!form.dueDate) return tr('Vui lòng chọn hạn thanh toán', 'Choose a due date');
    if (form.dueDate <= today) {
      return tr('Hạn thanh toán phải sau hôm nay ít nhất 1 ngày', 'The due date must be at least one day after today');
    }
  }
  return null;
};

export const bulkBillPayload = (form) => {
  const other = form.fee === 'OTHER';
  return {
    fees: [form.fee],
    period: other ? null : form.period,
    dueDate: form.dueDate || null,
    otherName: other ? form.otherName.trim() : null,
    otherAmount: other ? Number(form.otherAmount) : null,
    includeVacant: form.includeVacant,
  };
};

const MAX_LISTED = 5;

/** Các căn bị bỏ qua kèm lý do, chuỗi rỗng nếu không có. */
export const skippedText = (skipped, tr) => {
  if (skipped.length === 0) return '';
  const listed = skipped.slice(0, MAX_LISTED).map((s) => `${s.apartmentNumber} (${s.reason === 'NO_AREA'
    ? tr('chưa có diện tích', 'no area')
    : tr(`đã có khoản thu số ${s.existingBillId}`, `already has bill no. ${s.existingBillId}`)})`);
  const rest = skipped.length - listed.length;
  return tr(`Bỏ qua ${skipped.length} căn: `, `${skipped.length} skipped: `) + listed.join(', ')
    + (rest > 0 ? tr(` và ${rest} căn khác`, ` and ${rest} more`) : '') + '.';
};

/** Dòng xem trước trong hộp thoại. */
export const bulkBillSummary = (plan, tr) => [
  tr(
    `Sẽ tạo ${plan.bills.length} khoản thu, tổng ${formatMoney(plan.totalAmount)}đ.`,
    `${plan.bills.length} bills will be created, ${formatMoney(plan.totalAmount)} VND in total.`
  ),
  skippedText(plan.skipped, tr),
].filter(Boolean).join(' ');

/** Thông báo sau khi tạo. */
export const bulkBillResult = (plan, tr) => {
  const created = plan.bills.length;
  const skipped = skippedText(plan.skipped, tr);
  if (created === 0) {
    return { status: 'error', title: tr('Không tạo được', 'Nothing was created'), description: skipped };
  }
  return {
    status: skipped ? 'warning' : 'success',
    title: tr(`Đã tạo ${created} khoản thu`, `${created} bills created`),
    description: [tr('Đã gửi thông báo cho cư dân.', 'Residents have been notified.'), skipped].filter(Boolean).join(' '),
  };
};
