import { useEffect } from 'react';

/** Chỉ giữ các dòng đã chọn còn hiển thị; không đổi gì thì trả lại đúng mảng cũ. */
export const keepVisible = (selected, visibleIds) => {
  const next = selected.filter((id) => visibleIds.includes(id));
  return next.length === selected.length ? selected : next;
};

/** Mọi dòng đang hiển thị đều đã được chọn. */
export const isAllVisibleSelected = (selected, visibleIds) =>
  visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));

/** Lọc hoặc tìm kiếm xong thì bỏ chọn các dòng bị ẩn, để thao tác hàng loạt không chạm tới chúng. */
export const useVisibleSelection = (rows, setSelected) => {
  useEffect(() => {
    setSelected((prev) => keepVisible(prev, rows.map((row) => row.id)));
  }, [rows, setSelected]);
};
