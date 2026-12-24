# Wireframe BlueMoon

Bản khung giao diện (đen trắng, chưa có màu và hình thật) của 25 màn hình và 3 hộp thoại chính. Wireframe vẽ theo giao diện của phiên bản hiện tại; dữ liệu trong hình là dữ liệu mẫu.

Mỗi màn hình có bản SVG (mở và sửa được bằng Figma, Inkscape, draw.io) và bản PNG.

## Đăng ký và đăng nhập

| | |
|---|---|
| **Đăng nhập**<br>Tên đăng nhập và mật khẩu, hoặc Google<br>![Đăng nhập](auth/01-dang-nhap.png) | **Đăng ký**<br>Thông tin cư dân, căn hộ và trạng thái cư trú<br>![Đăng ký](auth/02-dang-ky.png) |
| **Xác thực tài khoản**<br>Nhập mã OTP gửi tới email để hoàn tất đăng ký<br>![Xác thực tài khoản](auth/03-xac-thuc-otp.png) | **Quên mật khẩu**<br>Nhập tên đăng nhập để nhận mã OTP<br>![Quên mật khẩu](auth/04-quen-mat-khau.png) |
| **Đặt lại mật khẩu**<br>Mật khẩu mới và mã OTP<br>![Đặt lại mật khẩu](auth/05-dat-lai-mat-khau.png) | |

## Ban quản lý

| | |
|---|---|
| **Trang chủ Quản trị**<br>Dashboard: số liệu chung, yêu cầu cư dân, thu phí, cư dân, thông báo, công việc<br>![Trang chủ Quản trị](admin/01-trang-chu.png) | **Hồ sơ cá nhân**<br>Thông tin tài khoản và căn hộ của quản trị viên<br>![Hồ sơ cá nhân](admin/02-ho-so.png) |
| **Phản ánh cư dân**<br>Xem phản ánh, bấm để đổi trạng thái, từ chối hoặc xóa<br>![Phản ánh cư dân](admin/03-phan-anh.png) | **Quản lý căn hộ**<br>Danh sách, lọc, thêm, đổi trạng thái, nhập và xuất Excel căn hộ<br>![Quản lý căn hộ](admin/04-can-ho.png) |
| **Quản lý cư dân**<br>Hồ sơ người đang ở trong chung cư: lọc, thêm, sửa, xóa, nhập và xuất Excel<br>![Quản lý cư dân](admin/05-cu-dan.png) | **Quản lý tài khoản**<br>Tài khoản đăng nhập: duyệt, khóa, lọc và gửi thông báo<br>![Quản lý tài khoản](admin/06-tai-khoan.png) |
| **Quản lý khoản thu**<br>Danh sách, lọc, tạo và xuất khoản thu<br>![Quản lý khoản thu](admin/07-khoan-thu.png) | **Quản lý đóng góp**<br>Khoản đóng góp, lượt đóng góp của cư dân, loại đóng góp<br>![Quản lý đóng góp](admin/08-dong-gop.png) |
| **Quản lý phiếu thu**<br>Hóa đơn tổng hợp: lọc, tạo, đánh dấu đã thu, xuất Word/PDF<br>![Quản lý phiếu thu](admin/09-phieu-thu.png) | **Quản lý đơn giá phí**<br>Đơn giá căn hộ, dịch vụ, gửi xe, điện, nước<br>![Quản lý đơn giá phí](admin/10-don-gia-phi.png) |
| **Hộp thoại tạo khoản thu cho tất cả căn hộ**<br>Chọn một loại phí, xem trước tổng tiền rồi lưu<br>![Hộp thoại tạo khoản thu cho tất cả căn hộ](admin/11-tat-ca-can.png) | **Tạo khoản thu điện nước**<br>Nhập chỉ số và tạo khoản thu cho nhiều căn hộ<br>![Tạo khoản thu điện nước](admin/12-dien-nuoc.png) |
| **Dịch vụ thông báo**<br>Danh sách thông báo đã gửi và gửi thông báo mới<br>![Dịch vụ thông báo](admin/13-thong-bao.png) | **Quản lý bãi đỗ xe**<br>Sơ đồ chỗ đỗ và thông tin chỗ đã đặt<br>![Quản lý bãi đỗ xe](admin/14-bai-do-xe.png) |

## Cư dân

| | |
|---|---|
| **Hồ sơ cư dân**<br>Thông tin cá nhân, đổi mật khẩu, căn hộ của mình<br>![Hồ sơ cư dân](user/01-ho-so.png) | **Trang chủ**<br>Giới thiệu và lịch hạn đóng tiền<br>![Trang chủ](user/02-trang-chu.png) |
| **Gửi phản ánh**<br>Danh sách phản ánh của mình và tạo phản ánh mới<br>![Gửi phản ánh](user/03-gui-phan-anh.png) | **Đăng ký gửi xe**<br>Chọn chỗ trống trên sơ đồ<br>![Đăng ký gửi xe](user/04-dang-ky-gui-xe.png) |
| **Hộp thoại đặt chỗ đỗ xe**<br>Căn hộ, ngày bắt đầu, số tháng, biển số xe<br>![Hộp thoại đặt chỗ đỗ xe](user/05-dat-cho-do-xe.png) | **Thanh toán khoản thu**<br>Danh sách khoản thu theo căn hộ<br>![Thanh toán khoản thu](user/06-thanh-toan.png) |
| **Hộp thoại mã QR thanh toán**<br>Quét mã hoặc chuyển khoản, tự cập nhật khi nhận được tiền<br>![Hộp thoại mã QR thanh toán](user/07-ma-qr-thanh-toan.png) | **Đóng góp thiện nguyện**<br>Thống kê đóng góp và các quỹ đang mở<br>![Đóng góp thiện nguyện](user/08-dong-gop.png) |
| **Hóa đơn tổng hợp của tôi**<br>Gộp các khoản chưa đóng thành một hóa đơn để thanh toán<br>![Hóa đơn tổng hợp của tôi](user/09-hoa-don-tong-hop.png) | |
