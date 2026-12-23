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

/** Lỗi nhập liệu đầu tiên, null nếu hợp lệ. Ô hạn thanh toán chỉ kiểm tra khi truyền today. */
export const bulkBillError = (form, tr, today) => {
  if (form.fees.length === 0) return tr('Vui lòng chọn ít nhất một loại phí', 'Select at least one fee');
  if (form.fees.includes('OTHER')) {
    if (!form.otherName.trim()) return tr('Vui lòng nhập tên phí khác', 'Enter a name for the other fee');
    if (!(Number(form.otherAmount) >= 1)) {
      return tr('Số tiền của phí khác phải lớn hơn 0', 'The other fee amount must be greater than 0');
    }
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
  const other = form.fees.includes('OTHER');
  return {
    fees: form.fees,
    period: form.period || null,
    dueDate: form.dueDate || null,
    otherName: other ? form.otherName.trim() : null,
    otherAmount: other ? Number(form.otherAmount) : null,
    includeVacant: form.includeVacant,
  };
};

/** Gộp các khoản theo căn hộ để hiện mỗi căn một dòng. */
export const rowsByApartment = (plan) => {
  const rows = new Map();
  const row = (number) => {
    if (!rows.has(number)) rows.set(number, { apartmentNumber: number, area: null, amounts: {}, skipped: {}, total: 0 });
    return rows.get(number);
  };
  (plan?.bills || []).forEach((bill) => {
    const r = row(bill.apartmentNumber);
    r.area = bill.area;
    r.amounts[bill.fee] = bill.amount;
    r.total += bill.amount;
  });
  (plan?.skipped || []).forEach((item) => {
    row(item.apartmentNumber).skipped[item.fee] = item;
  });
  return [...rows.values()].sort((a, b) => a.apartmentNumber.localeCompare(b.apartmentNumber));
};

export const skipReason = (item, tr) =>
  item.reason === 'NO_AREA'
    ? tr('Căn hộ chưa có diện tích', 'The apartment has no area')
    : tr(`Đã có khoản thu số ${item.existingBillId}: ${item.existingDescription}`,
      `Already billed, bill no. ${item.existingBillId}: ${item.existingDescription}`);

/** Kết quả hiển thị sau khi tạo. */
export const bulkBillResult = (plan, tr) => {
  const created = plan.bills.length;
  const skipped = plan.skipped.length;
  if (created === 0) {
    return {
      status: 'error',
      title: tr('Không tạo được', 'Nothing was created'),
      summary: tr('Mọi căn hộ đều đã có khoản này hoặc chưa có diện tích.', 'Every apartment already has this fee or has no area.'),
    };
  }
  const apartments = new Set(plan.bills.map((b) => b.apartmentNumber)).size;
  const done = tr(
    `Đã tạo ${created} khoản thu cho ${apartments} căn hộ và gửi thông báo cho cư dân.`,
    `Created ${created} bills for ${apartments} apartments and notified the residents.`
  );
  return skipped === 0
    ? { status: 'success', title: tr('Thành công', 'Success'), summary: done }
    : {
      status: 'warning',
      title: tr('Chỉ tạo được một phần', 'Partly created'),
      summary: `${done} ${tr(`Bỏ qua ${skipped} khoản, xem lý do trong bảng.`, `${skipped} skipped, see the table for reasons.`)}`,
    };
};

