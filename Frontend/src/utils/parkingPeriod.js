/** Một tháng gửi xe tính 30 ngày, khớp với cách backend tính phí (BillService.parkingMonths). */
export const DAYS_PER_PARKING_MONTH = 30;

/** Ngày kết thúc (yyyy-MM-dd) khi thuê `months` tháng kể từ `startDate`. */
export const parkingEndDate = (startDate, months) => {
  if (!startDate || !months) return '';
  const [y, m, d] = startDate.split('-').map(Number);
  const end = new Date(Date.UTC(y, m - 1, d + DAYS_PER_PARKING_MONTH * Number(months)));
  return end.toISOString().slice(0, 10);
};
