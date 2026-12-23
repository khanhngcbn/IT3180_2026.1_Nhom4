// Loại phản ánh lưu bằng mã tiếng Anh trong database; hiển thị theo ngôn ngữ đang chọn.
export const COMPLAINT_TYPES = {
  Security: ['An ninh', 'Security'],
  Technical: ['Kỹ thuật', 'Technical'],
  'Noise-Order': ['Tiếng ồn - Trật tự', 'Noise / Order'],
  'Resident Rights': ['Quyền lợi cư dân', 'Resident Rights'],
  Other: ['Khác', 'Other'],
};

/** complaintTypeLabel('Noise-Order', tr) -> "Tiếng ồn - Trật tự" khi đang dùng tiếng Việt */
export const complaintTypeLabel = (value, tr) => {
  const labels = COMPLAINT_TYPES[value];
  return labels ? tr(labels[0], labels[1]) : value;
};
