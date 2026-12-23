import { useEffect, useRef } from 'react';
import api from 'services/apiConfig';

/**
 * Khi cửa sổ mã QR đang mở, hỏi backend vài giây một lần xem khoản đã được SePay báo
 * "Đã thanh toán" chưa. Thấy PAID thì gọi onPaid một lần để màn hình tự cập nhật.
 *
 * @param {string|null} url     API trả về đối tượng có trường status (null = không theo dõi)
 * @param {function}   onPaid   gọi khi status chuyển sang PAID
 * @param {number}     interval khoảng cách giữa hai lần hỏi (ms)
 */
export default function usePaymentWatcher(url, onPaid, interval = 3000) {
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  useEffect(() => {
    if (!url) return undefined;
    let stopped = false;
    let timer;

    const check = async () => {
      try {
        const res = await api.get(url);
        if (!stopped && res.data?.status === 'PAID') {
          stopped = true;
          onPaidRef.current?.(res.data);
          return;
        }
      } catch (e) {
        // Lỗi mạng tạm thời: lần sau thử lại
      }
      if (!stopped) timer = setTimeout(check, interval);
    };
    timer = setTimeout(check, interval);

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [url, interval]);
}
