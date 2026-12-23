import { billTypeLabel } from './billType';

/** '2026-12-24' hoặc '2026-12' -> '2026-11' */
export const previousMonth = (day) => {
  const [year, month] = day.split('-').map(Number);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
};

/** '2026-11' -> '11/2026' */
export const monthLabel = (period) => {
  const [year, month] = (period || '').split('-');
  return month ? `${Number(month)}/${year}` : '';
};

/**
 * Đổi kết quả của API tạo điện nước hàng loạt thành thông báo cho Kế toán.
 * Chỉ báo thành công khi mọi khoản đều được tạo; khoản nào không tạo thì nêu lý do.
 */
export const utilityBillResult = (data, tr) => {
  const created = data.billsCount || 0;
  const skipped = data.skipped || [];
  const month = monthLabel(data.usagePeriod);
  const reasons = skipped.map((item) => {
    const kind = billTypeLabel(item.billType, tr);
    const apartment = tr(`Căn ${item.apartmentNumber}`, `Apartment ${item.apartmentNumber}`);
    if (item.reason === 'NO_PRICE') {
      return `${apartment}: ${tr(`${kind} bằng 0đ, kiểm tra lại đơn giá`, `${kind} comes to 0 VND, check the unit price`)}`;
    }
    return `${apartment}: ${tr(`${kind} tháng ${month} đã có`, `${kind} for ${month} already exists`)} (${tr('khoản thu số', 'bill no.')} ${item.existingBillId}: ${item.existingDescription || ''})`;
  });

  if (created === 0) {
    return {
      status: 'error',
      title: tr('Không tạo được', 'Nothing was created'),
      summary: tr('Không có khoản thu điện nước nào được tạo.', 'No utility bill was created.'),
      reasons,
    };
  }
  const summary = tr(
    `Đã tạo ${created} khoản thu điện nước tháng ${month}.`,
    `Created ${created} utility bills for ${month}.`
  );
  if (skipped.length === 0) {
    return { status: 'success', title: tr('Thành công', 'Success'), summary, reasons };
  }
  return {
    status: 'warning',
    title: tr('Chỉ tạo được một phần', 'Partly created'),
    summary: `${summary} ${tr(`${skipped.length} khoản không được tạo:`, `${skipped.length} not created:`)}`,
    reasons,
  };
};

/** Bản rút gọn cho thông báo nổi: tối đa 3 lý do, phần đầy đủ nằm ở khung đầu trang. */
export const shortResult = ({ summary, reasons }) =>
  [summary, reasons.slice(0, 3).join('; ') + (reasons.length > 3 ? '…' : '')].filter(Boolean).join(' ');
