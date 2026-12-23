// Trạng thái cư trú và các phép tính dùng chung cho trang Quản lý cư dân và dashboard.

export const RESIDENT_STATUSES = ['THUONGTRU', 'TAMTRU', 'TAMVANG'];

export const residentStatusLabel = (status, tr) => {
  switch (status) {
    case 'THUONGTRU':
      return tr('Thường trú', 'Permanent');
    case 'TAMTRU':
      return tr('Tạm trú', 'Temporary');
    case 'TAMVANG':
      return tr('Tạm vắng', 'Away');
    default:
      return tr('Chưa rõ', 'Unknown');
  }
};

export const residentStatusColor = (status) =>
  ({ THUONGTRU: 'green', TAMTRU: 'blue', TAMVANG: 'orange' }[status] || 'gray');

/** Hồ sơ cũ có thể lưu male/female; giao diện thống nhất dùng Nam/Nữ. */
export const genderValue = (gender) => ({ male: 'Nam', female: 'Nữ' }[(gender || '').toLowerCase()] || gender || '');

/** Lỗi của ngày sinh yyyy-MM-dd so với hôm nay: 'missing', 'future', 'tooOld' hoặc null nếu hợp lệ. */
export const birthDateError = (dateOfBirth, today) => {
  if (!dateOfBirth) return 'missing';
  if (dateOfBirth > today) return 'future';
  return ageOn(dateOfBirth, today) > 120 ? 'tooOld' : null;
};

/** Tuổi tròn tính đến ngày `today` (yyyy-MM-dd), từ ngày sinh yyyy-MM-dd. */
export const ageOn = (dateOfBirth, today) => {
  if (!dateOfBirth || !today) return null;
  const [y, m, d] = dateOfBirth.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  let age = ty - y;
  if (tm < m || (tm === m && td < d)) age -= 1;
  return age;
};

/** Lọc danh sách cư dân theo từ khóa (tên, căn hộ, không phân biệt dấu), trạng thái và căn hộ. */
export const filterResidents = (residents, { query = '', status = '', apartment = '', gender = '' } = {}) => {
  const fold = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const q = fold(query.trim());
  return residents.filter((r) => {
    if (status && r.status !== status) return false;
    if (apartment && ![r.apartmentNumber, ...(r.apartmentNumbers || [])].includes(apartment)) return false;
    if (gender && r.gender !== gender) return false;
    if (!q) return true;
    return fold(r.fullName).includes(q) || fold(r.apartmentNumber).includes(q);
  });
};
