# BÁO CÁO KIỂM THỬ HỆ THỐNG
## WEBSITE BÁN NỘI THẤT TRỰC TUYẾN - NOITHAT STORE

---

# CHƯƠNG 1: TỔNG QUAN DỰ ÁN

## 1.1 Bối cảnh và lý do chọn đề tài

### Bối cảnh
Hiện nay, nhu cầu tiêu dùng nội thất tại thị trường Việt Nam ngày càng tăng cao. Tuy nhiên, việc tiếp cận sản phẩm nội thất vẫn gặp nhiều khó khăn do:
- Khách hàng phải tới trực tiếp cửa hàng để xem sản phẩm, tiêu tốn thời gian và chi phí di chuyển
- Không có nền tảng thương mại điện tử chuyên biệt cung cấp dịch vụ tư vấn sản phẩm nội thất một cách hiệu quả
- Quy trình mua hàng, thanh toán và theo dõi đơn hàng chưa được tối ưu hóa

Để giải quyết các vấn đề trên, nhóm đã phát triển **Website Bán Nội Thất Trực Tuyến (NoiThat Store)** - một nền tảng thương mại điện tử tích hợp các chức năng quản lý sản phẩm, đơn hàng, tài khoản người dùng, và đặc biệt là chatbot AI tư vấn sản phẩm để cải thiện trải nghiệp khách hàng.

### Lý do chọn đề tài
1. **Tính thực tiễn cao**: Hệ thống giải quyết nhu cầu thực tế của thị trường kinh doanh nội thất Việt Nam
2. **Độ phức tạp và quy mô**: Website bao gồm nhiều module chính (người dùng, sản phẩm, đơn hàng, thanh toán, chatbot AI, quản lý kho), đòi hỏi kiểm thử toàn diện
3. **Kỹ thuật hiện đại**: Sử dụng stack công nghệ hiện đại (React/Vite frontend, ASP.NET Core backend, MySQL database) có nhu cầu kiểm thử cao về hiệu suất, bảo mật, và khả năng tích hợp
4. **Tính quan trọng của dữ liệu**: Hệ thống quản lý thông tin khách hàng, đơn hàng, sản phẩm - các dữ liệu nhạy cảm cần đảm bảo tính toàn vẹn và an toàn
5. **Yêu cầu về trải nghiệp người dùng**: Cần kiểm thử UI/UX để đảm bảo hệ thống dễ sử dụng trên các thiết bị khác nhau

---

## 1.2 Mục tiêu và phạm vi của đề tài

### **Mục tiêu**

Mục tiêu chính của bài kiểm thử là:

1. **Đánh giá chất lượng hệ thống**
   - Xác định mức độ tuân thủ với các yêu cầu hệ thống ban đầu
   - Kiểm tra tính chính xác của các chức năng chính

2. **Phát hiện và ghi nhận lỗi**
   - Tìm ra các lỗi logic, lỗi hiển thị, lỗi dữ liệu
   - Phân loại mức độ nghiêm trọng của từng lỗi (Critical, High, Medium, Low)
   - Ghi nhận đầy đủ chi tiết để giúp đội phát triển sửa chữa

3. **Đảm bảo tính năng hoạt động đúng đặc tả**
   - Kiểm thử từng use case theo yêu cầu
   - Kiểm tra các trường hợp biên (edge cases)
   - Đảm bảo toàn bộ flow người dùng chạy mượt mà

4. **Đánh giá hiệu suất và độ ổn định**
   - Kiểm thử khả năng xử lý dữ liệu lớn
   - Đo thời gian phản hồi của API
   - Kiểm thử tính ổn định trong điều kiện tải cao

5. **Kiểm tra bảo mật**
   - Xác thực JWT token và phân quyền theo role (Admin, Staff, Customer)
   - Đảm bảo dữ liệu nhạy cảm được bảo vệ
   - Kiểm tra CORS và xác thực API

6. **Xác minh trải nghiệm người dùng**
   - Kiểm thử giao diện trên các trình duyệt khác nhau
   - Kiểm tra responsive design trên mobile, tablet, desktop
   - Đảm bảo tính trực quan và dễ sử dụng

---

### **Phạm vi (Scope)**

#### **Các chức năng/module ĐƯỢC kiểm thử:**

**1. Module Xác thực & Tài khoản Người dùng**
- Đăng ký tài khoản mới
- Đăng nhập/Đăng xuất
- Quên mật khẩu - gửi email reset
- Cập nhật thông tin cá nhân
- Xem lịch sử đơn hàng

**2. Module Quản lý Sản phẩm**
- Hiển thị danh sách sản phẩm
- Tìm kiếm sản phẩm theo tên, danh mục
- Lọc sản phẩm theo giá, nhà cung cấp, danh mục
- Xem chi tiết sản phẩm
- Hiển thị tồn kho
- Hiển thị nhà cung cấp (Supplier)

**3. Module Giỏ hàng & Thanh toán**
- Thêm sản phẩm vào giỏ hàng
- Cập nhật số lượng sản phẩm trong giỏ
- Xóa sản phẩm khỏi giỏ
- Tính toán tổng tiền chính xác
- Checkout đơn hàng
- Xác nhận thanh toán

**4. Module Đơn hàng**
- Tạo đơn hàng
- Xem danh sách đơn hàng của khách hàng
- Xem chi tiết đơn hàng
- Theo dõi trạng thái đơn hàng
- Hủy đơn hàng
- In hoá đơn (cho Admin)

**5. Module Chatbot AI Tư vấn**
- Khả năng hiểu ý định người dùng
- Trả lời câu hỏi FAQ
- Gợi ý sản phẩm phù hợp dựa trên nhu cầu
- Tránh gợi ý sản phẩm trùng lặp
- Chuyển hướng đến hỗ trợ nhân viên khi cần

**6. Module Quản lý Kho (Inventory) - Admin**
- Xem tổng quan tồn kho
- Quản lý nhà cung cấp (CRUD)
- Nhập kho sản phẩm mới
- Cập nhật số lượng tồn kho
- Xem lịch sử nhập kho

**7. Module Quản lý đơn hàng - Admin**
- Xem danh sách tất cả đơn hàng
- Xem chi tiết đơn hàng
- Cập nhật trạng thái đơn hàng
- In hoá đơn
- Theo dõi thanh toán

**8. Module Quản lý Danh mục - Admin**
- CRUD danh mục sản phẩm
- Xem hiển thị danh mục trên frontend

**9. Module Bình luận & Đánh giá**
- Khách hàng viết bình luận/đánh giá sản phẩm
- Hiển thị bình luận trên trang sản phẩm
- Admin xem & quản lý bình luận

#### **Các chức năng/module KHÔNG nằm trong phạm vi kiểm thử:**

- Các tính năng chưa được impliment (thanh toán online với cổng Stripe/MoMo nếu chưa hoàn thiện)
- Các tính năng ngoài phạm vi (ví dụ: tích hợp ERP bên thứ ba, đồng bộ kho với chi nhánh khác)
- Kiểm thử hiệu năng cực cao (load testing với hàng triệu đơn hàng đồng thời)
- Kiểm thử an toàn thông tin chuyên sâu (penetration testing)
- Kiểm thử trên các trình duyệt lạc hậu (IE 6, IE 7, v.v.)
- Kiểm thử trên thiết bị cũ (Android 4.0, iOS 8, v.v.)

#### **Môi trường kiểm thử:**

- **Frontend**: Chrome, Firefox, Safari (phiên bản mới nhất), Mobile browsers
- **Backend**: ASP.NET Core Web API (.NET 9)
- **Database**: MySQL
- **API Testing**: Postman, Thunder Client
- **Công cụ**: React DevTools, Network Inspector, VS Code, Database Manager

#### **Dữ liệu kiểm thử:**

- Dữ liệu mẫu: 50+ sản phẩm, 5+ danh mục, 10+ nhà cung cấp
- Tài khoản test: Admin, Staff, Customer (với các quyền khác nhau)
- Các tình huống test bao gồm: hợp lệ, không hợp lệ, biên, bất thường

---

**Người chuẩn bị**: Tim kiểm thử  
**Ngày chuẩn bị**: Tháng 4, 2026  
**Thời hạn kiểm thử**: 2-3 tuần

---

# CHƯƠNG 2: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

## 2.1 Đặc tả yêu cầu hệ thống (Requirement Specification)

### 2.1.1 Yêu cầu chức năng (Functional Requirements)

#### **A. Module Xác thực & Quản lý Tài khoản**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-01 | Đăng ký tài khoản | Người dùng có thể tạo tài khoản mới với email và mật khẩu |
| FR-02 | Xác nhận email | Hệ thống gửi email xác nhận khi người dùng đăng ký |
| FR-03 | Đăng nhập | Người dùng đăng nhập bằng email và mật khẩu |
| FR-04 | Quên mật khẩu | Người dùng có thể yêu cầu reset mật khẩu qua email |
| FR-05 | Thay đổi mật khẩu | Người dùng đã đăng nhập có thể thay đổi mật khẩu cũ |
| FR-06 | Cập nhật hồ sơ | Người dùng có thể cập nhật tên, số điện thoại, địa chỉ |
| FR-07 | Xem lịch sử đơn hàng | Khách hàng xem danh sách tất cả đơn hàng của mình |
| FR-08 | Đăng xuất | Người dùng có thể đăng xuất khỏi hệ thống |

#### **B. Module Quản lý Sản phẩm**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-09 | Hiển thị danh sách sản phẩm | Khách hàng xem danh sách sản phẩm với phân trang |
| FR-10 | Tìm kiếm sản phẩm | Tìm kiếm sản phẩm theo tên, từ khóa |
| FR-11 | Lọc sản phẩm | Lọc theo danh mục, khoảng giá, nhà cung cấp, độ sẵn có |
| FR-12 | Xem chi tiết sản phẩm | Xem thông tin chi tiết, ảnh, giá, tồn kho, nhà cung cấp |
| FR-13 | Hiển thị tồn kho | Hiển thị số lượng tồn kho, cảnh báo hết hàng |
| FR-14 | Xem nhà cung cấp | Hiển thị thông tin nhà cung cấp sản phẩm |
| FR-15 | CRUD Sản phẩm (Admin) | Admin có thể tạo, sửa, xóa sản phẩm |
| FR-16 | Tải ảnh sản phẩm | Admin có thể tải ảnh cho sản phẩm |
| FR-17 | Quản lý danh mục (Admin) | Admin có thể tạo, sửa, xóa danh mục sản phẩm |

#### **C. Module Giỏ hàng & Thanh toán**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-18 | Thêm vào giỏ hàng | Thêm sản phẩm vào giỏ hàng với số lượng |
| FR-19 | Cập nhật số lượng | Tăng/giảm số lượng sản phẩm trong giỏ |
| FR-20 | Xóa khỏi giỏ hàng | Xóa sản phẩm khỏi giỏ |
| FR-21 | Tính toán tổng tiền | Hệ thống tính chính xác tổng tiền giỏ hàng |
| FR-22 | Lưu giỏ hàng | Giỏ hàng được lưu trong localStorage |
| FR-23 | Checkout | Khách hàng thực hiện checkout đơn hàng |
| FR-24 | Xác nhận thanh toán | Hệ thống xác nhận thanh toán thành công |
| FR-25 | Gửi email xác nhận | Gửi email xác nhận đơn hàng tới khách hàng |

#### **D. Module Đơn hàng**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-26 | Tạo đơn hàng | Tạo đơn hàng từ giỏ hàng |
| FR-27 | Xem chi tiết đơn hàng | Xem thông tin chi tiết đơn hàng (sản phẩm, giá, trạng thái) |
| FR-28 | Theo dõi trạng thái | Theo dõi trạng thái đơn hàng (Chờ xác nhận, Đã xác nhận, Đang giao, Đã giao) |
| FR-29 | Hủy đơn hàng | Khách hàng có thể hủy đơn hàng nếu chưa giao |
| FR-30 | Cập nhật trạng thái (Admin) | Admin cập nhật trạng thái đơn hàng |
| FR-31 | In hoá đơn (Admin) | Admin có thể in hoá đơn đơn hàng |
| FR-32 | Xem danh sách đơn hàng (Admin) | Admin xem danh sách tất cả đơn hàng |
| FR-33 | Số điện thoại xác nhận | Khách hàng có thể kiểm tra đơn hàng bằng SĐT |

#### **E. Module Chatbot AI Tư vấn**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-34 | Hiểu ý định người dùng | Chatbot phân tích ý định người dùng từ câu hỏi |
| FR-35 | Trả lời FAQ | Trả lời các câu hỏi thường gặp về sản phẩm, thanh toán, giao hàng |
| FR-36 | Gợi ý sản phẩm | Gợi ý sản phẩm phù hợp dựa trên nhu cầu của khách hàng |
| FR-37 | Tránh gợi ý trùng | Không gợi ý sản phẩm trùng lặp trong một cuộc hội thoại |
| FR-38 | Liên kết sản phẩm | Cung cấp link trực tiếp đến sản phẩm gợi ý |
| FR-39 | Chuyển hướng hỗ trợ | Chuyển đến nhân viên hỗ trợ khi cần sự giúp đỡ từ con người |
| FR-40 | Lưu lịch sử | Lưu lịch sử hội thoại để phục vụ tư vấn tốt hơn |

#### **F. Module Quản lý Kho (Inventory) - Admin**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-41 | Xem tổng quan kho | Admin xem thống kê tồn kho tổng thể |
| FR-42 | CRUD Nhà cung cấp | Tạo, sửa, xóa thông tin nhà cung cấp |
| FR-43 | Nhập kho | Tạo phiếu nhập kho với chi tiết sản phẩm |
| FR-44 | Cập nhật tồn kho | Cập nhật số lượng tồn kho khi nhập hàng |
| FR-45 | Cảnh báo tồn kho | Cảnh báo khi tồn kho dưới mức tối thiểu |
| FR-46 | Xem lịch sử nhập kho | Xem chi tiết các phiếu nhập kho |
| FR-47 | Gán nhà cung cấp | Gán nhà cung cấp cho sản phẩm |

#### **G. Module Bình luận & Đánh giá**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-48 | Viết bình luận | Khách hàng viết bình luận/đánh giá sản phẩm |
| FR-49 | Hiển thị bình luận | Hiển thị bình luận trên trang chi tiết sản phẩm |
| FR-50 | Quản lý bình luận (Admin) | Admin xem, phê duyệt, xóa bình luận |
| FR-51 | Xếp hạng sao | Khách hàng đánh giá sản phẩm từ 1-5 sao |

#### **H. Module Phân quyền & Bảo mật**

| ID | Yêu cầu | Mô tả |
|---|---|---|
| FR-52 | JWT Authentication | Sử dụng JWT token để xác thực người dùng |
| FR-53 | Phân quyền Admin | Admin có toàn quyền quản lý hệ thống |
| FR-54 | Phân quyền Staff | Staff có thể quản lý đơn hàng, kho hàng |
| FR-55 | Phân quyền Customer | Khách hàng chỉ có quyền xem dữ liệu cá nhân |
| FR-56 | CORS Configuration | Cấu hình CORS để chỉ cho phép frontend hợp lệ |
| FR-57 | Xác thực API | Mỗi request API phải kèm JWT token hợp lệ |

---

### 2.1.2 Yêu cầu phi chức năng (Non-functional Requirements)

#### **A. Yêu cầu về Hiệu suất (Performance)**

| ID | Yêu cầu | Tiêu chí | Mô tả |
|---|---|---|---|
| NFR-01 | Thời gian tải trang | < 3 giây | Trang chủ phải tải xong trong 3 giây trên kết nối 3G |
| NFR-02 | Thời gian phản hồi API | < 500ms | Các API endpoint phải trả lời trong vòng 500ms |
| NFR-03 | Khả năng xử lý đồng thời | 1000 users | Hệ thống phải xử lý 1000 người dùng đồng thời |
| NFR-04 | Tối ưu hóa cơ sở dữ liệu | < 1000 truy vấn/phút | Database không được bị quá tải |
| NFR-05 | Caching | 30% giảm thời gian | Cache sản phẩm để tăng tốc độ |
| NFR-06 | Kích thước request/response | < 1MB | Dữ liệu transfer phải nhỏ gọn |

#### **B. Yêu cầu về Bảo mật (Security)**

| ID | Yêu cầu | Tiêu chí | Mô tả |
|---|---|---|---|
| NFR-07 | Mã hóa mật khẩu | BCrypt | Mật khẩu phải được mã hóa bằng BCrypt |
| NFR-08 | HTTPS | SSL/TLS | Tất cả dữ liệu truyền qua HTTPS |
| NFR-09 | JWT Token | 12 giờ | Token JWT hết hạn sau 12 giờ |
| NFR-10 | SQL Injection Protection | Parameterized Query | Sử dụng parameterized query chống SQL injection |
| NFR-11 | XSS Protection | Input Sanitization | Lọc và làm sạch input từ người dùng |
| NFR-12 | CSRF Protection | Token CSRF | Sử dụng CSRF token cho các thao tác thay đổi dữ liệu |
| NFR-13 | Bảo vệ dữ liệu cá nhân | GDPR | Tuân thủ các yêu cầu bảo vệ dữ liệu cá nhân |
| NFR-14 | Audit Log | Ghi log mọi hoạt động | Ghi log tất cả các hoạt động quan trọng |

#### **C. Yêu cầu về Khả năng tương thích (Compatibility)**

| ID | Yêu cầu | Tiêu chí | Mô tả |
|---|---|---|---|
| NFR-15 | Trình duyệt | Chrome, Firefox, Safari, Edge | Hỗ trợ các trình duyệt phổ biến |
| NFR-16 | Phiên bản trình duyệt | 2 phiên bản gần nhất | Hỗ trợ 2 phiên bản gần nhất của mỗi trình duyệt |
| NFR-17 | Responsive Design | Mobile, Tablet, Desktop | Giao diện thích ứng với các kích thước màn hình |
| NFR-18 | Độ phân giải màn hình | 320px - 2560px | Hỗ trợ từ điện thoại đến màn hình 4K |
| NFR-19 | Hệ điều hành | Windows, macOS, Linux | Backend chạy được trên các OS chính |
| NFR-20 | Database | MySQL 5.7+ | Tương thích với MySQL từ phiên bản 5.7+ |

#### **D. Yêu cầu về Giao diện người dùng (UI/UX)**

| ID | Yêu cầu | Tiêu chí | Mô tả |
|---|---|---|---|
| NFR-21 | Dễ sử dụng | SUS score > 70 | Giao diện trực quan, dễ hiểu |
| NFR-22 | Thời gian học tập | < 5 phút | Người dùng mới có thể sử dụng cơ bản trong 5 phút |
| NFR-23 | Accessibility | WCAG 2.1 Level AA | Hỗ trợ người dùng khuyết tật |
| NFR-24 | Responsive | Mobile-first | Thiết kế ưu tiên mobile trước |
| NFR-25 | Feedback | Thông báo rõ ràng | Hiển thị thông báo lỗi và thành công rõ ràng |
| NFR-26 | Ngôn ngữ | Tiếng Việt | Giao diện hoàn toàn bằng tiếng Việt |

#### **E. Yêu cầu về Độ tin cậy & Khả dụng (Reliability)**

| ID | Yêu cầu | Tiêu chí | Mô tả |
|---|---|---|---|
| NFR-27 | Availability | 99.5% uptime | Hệ thống phải hoạt động 99.5% thời gian |
| NFR-28 | Backup & Restore | Hàng ngày | Sao lưu dữ liệu hàng ngày |
| NFR-29 | Disaster Recovery | 4 giờ RTO | Phục hồi dữ liệu trong 4 giờ nếu thảm họa |
| NFR-30 | Error Handling | Graceful degradation | Hệ thống phải xử lý lỗi một cách nhã nhặn |
| NFR-31 | Logging | Chi tiết lỗi | Ghi log chi tiết mọi lỗi xảy ra |
| NFR-32 | Monitoring | Theo dõi real-time | Theo dõi tình trạng hệ thống real-time |

#### **F. Yêu cầu về Khả năng bảo trì (Maintainability)**

| ID | Yêu cầu | Tiêu chí | Mô tả |
|---|---|---|---|
| NFR-33 | Cách tiếp cận code | Clean Code | Tuân theo nguyên tắc Clean Code |
| NFR-34 | Documentation | Đầy đủ | Tài liệu API, cơ sở dữ liệu phải đầy đủ |
| NFR-35 | Version Control | Git | Sử dụng Git để quản lý phiên bản code |
| NFR-36 | Unit Test | > 80% coverage | Phải có unit test với độ bao phủ > 80% |
| NFR-37 | CI/CD | Tự động | Có pipeline CI/CD để kiểm thử tự động |
| NFR-38 | Code Review | Bắt buộc | Phải có code review trước khi merge |

---

## 2.2 Kiến trúc hệ thống

### 2.2.1 Sơ đồ kiến trúc tổng thể

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React/Vite)                    │
│  - Trang chủ, danh sách sản phẩm, chi tiết sản phẩm        │
│  - Giỏ hàng, checkout, lịch sử đơn hàng                    │
│  - Admin dashboard, quản lý sản phẩm/đơn hàng              │
│  - Chatbot AI tư vấn                                       │
└─────────────────────────────────────────────────────────────┘
                              ↓ HTTP/HTTPS
┌─────────────────────────────────────────────────────────────┐
│              BACKEND API (ASP.NET Core .NET 9)              │
│  - AuthController (login, register, profile)               │
│  - ProductsController (CRUD sản phẩm)                      │
│  - OrdersController (quản lý đơn hàng)                     │
│  - InventoryController (quản lý kho, nhà cung cấp)        │
│  - ChatController (AI tư vấn)                              │
│  - ReviewController (bình luận/đánh giá)                   │
└─────────────────────────────────────────────────────────────┘
                              ↓ SQL
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE (MySQL)                         │
│  - Users, Products, Categories, Suppliers                  │
│  - Orders, OrderItems, Reviews, StockReceipts             │
│  - ChatHistory                                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2.2 Công nghệ sử dụng

| Thành phần | Công nghệ | Phiên bản |
|---|---|---|
| **Frontend Framework** | React | 18.3.1 |
| **Build Tool** | Vite | 5.4.10 |
| **Routing** | React Router | 6.28.0 |
| **Backend Framework** | ASP.NET Core Web API | .NET 9.0 |
| **ORM/Data Access** | Dapper | 2.1.66 |
| **Authentication** | JWT Bearer | 9.0.3 |
| **Database** | MySQL | 5.7+ |
| **Database Driver** | MySqlConnector | 2.4.0 |
| **Password Hashing** | BCrypt.Net-Next | 4.0.3 |
| **AI Service** | Google Gemini | 2.0-flash |
| **API Documentation** | Swagger/OpenAPI | 7.2.0 |
| **Version Control** | Git | latest |

---

# CHƯƠNG 3: KẾ HOẠCH VÀ CHIẾN LƯỢC KIỂM THỬ

## 3.1 Cấp độ và Phương pháp kiểm thử

### 3.1.1 Cấp độ Kiểm thử (Test Levels)

#### **1. Kiểm thử Đơn vị (Unit Testing)**
- **Phạm vi**: Kiểm thử các function, method, class riêng lẻ
- **Đối tượng**: Các repository, service, controller
- **Công cụ**: xUnit, Moq (Backend); Jest, React Testing Library (Frontend)
- **Mục đích**: Đảm bảo logic của từng module đúng
- **Kỹ sư thực hiện**: Developer (khi develop)
- **Phạm vi bao phủ mục tiêu**: > 80%

#### **2. Kiểm thử Tích hợp (Integration Testing)**
- **Phạm vi**: Kiểm thử sự tương tác giữa các component
- **Ví dụ**: 
  - Frontend gọi API, API trả lại dữ liệu từ Database
  - AuthController gọi UserRepository, UserService
  - OrdersService gọi ProductRepository và InventoryRepository
- **Công cụ**: Postman, Thunder Client, Integration Test Framework
- **Mục đích**: Đảm bảo các thành phần làm việc tốt với nhau
- **Kỹ sư thực hiện**: QA, Developer

#### **3. Kiểm thử Hệ thống (System Testing)**
- **Phạm vi**: Kiểm thử toàn bộ hệ thống từ đầu đến cuối
- **Use Case**:
  - Khách hàng đăng ký → đăng nhập → xem sản phẩm → thêm giỏ hàng → checkout → theo dõi đơn hàng
  - Admin quản lý sản phẩm → nhập kho → xem đơn hàng → in hoá đơn
- **Công cụ**: Selenium, Cypress, Manual Testing
- **Mục đích**: Đảm bảo hệ thống hoạt động đúng toàn bộ quy trình
- **Kỹ sư thực hiện**: QA

#### **4. Kiểm thử Chấp nhận (UAT - User Acceptance Testing)**
- **Phạm vi**: Kiểm thử theo góc độ người dùng
- **Các kịch bản**:
  - Khách hàng tiêu dùng: mua hàng, theo dõi, đánh giá sản phẩm
  - Admin: quản lý kho, đơn hàng, sản phẩm
  - Chatbot: tư vấn sản phẩm, trả lời FAQ
- **Công cụ**: Manual Testing
- **Mục đích**: Đảm bảo hệ thống đáp ứng yêu cầu kinh doanh
- **Kỹ sư thực hiện**: Product Owner, End-user

---

### 3.1.2 Phương pháp Kiểm thử (Test Methods)

#### **1. Kiểm thử Hộp Đen (Black-box Testing)**
- **Mô tả**: Kiểm thử dựa trên input/output mà không cần biết nội bộ code
- **Áp dụng**: Hầu hết System Testing, UAT
- **Ưu điểm**: Tương tự cách người dùng sử dụng; phát hiện lỗi thực tế
- **Nhược điểm**: Có thể bỏ sót corner cases

**Ví dụ**:
- Input: Nhập email không hợp lệ
- Output: Hiển thị lỗi "Email không hợp lệ"

#### **2. Kiểm thử Hộp Trắng (White-box Testing)**
- **Mô tả**: Kiểm thử biết rõ nội bộ code, logic
- **Áp dụng**: Unit Testing, Integration Testing
- **Ưu điểm**: Phát hiện lỗi logic sâu, bao phủ chi tiết
- **Nhược điểm**: Chỉ developer mới dễ làm

**Ví dụ**:
- Kiểm thử tất cả nhánh trong if-else, loop
- Kiểm thử exception handling

#### **3. Kiểm thử Bình thường (Smoke Testing)**
- **Mô tả**: Kiểm thử các chức năng chính trước tiên
- **Khi nào**: Khi build mới xong
- **Mục đích**: Phát hiện lỗi lớn nhanh chóng
- **Ví dụ**: Login hoạt động? Trang chủ tải được? API response đúng format?

#### **4. Kiểm thử Hồi quy (Regression Testing)**
- **Mô tả**: Re-test các chức năng cũ sau khi có thay đổi
- **Khi nào**: Sau khi fix bug hoặc thêm feature
- **Mục đích**: Đảm bảo fix không phá hỏng chức năng khác

---

### 3.1.3 Kỹ thuật Thiết kế Kịch bản (Test Case Design Techniques)

#### **1. Phân vùng tương đương (Equivalence Partitioning)**
- **Mô tả**: Chia input thành các nhóm tương đương, chỉ test 1 giá trị mỗi nhóm

**Ví dụ - Kiểm thử độ tuổi**:
- Nhóm 1: < 18 (Invalid) - test 15
- Nhóm 2: 18-65 (Valid) - test 30
- Nhóm 3: > 65 (Invalid) - test 70

**Ví dụ - Giá sản phẩm**:
- Nhóm 1: ≤ 0 (Invalid)
- Nhóm 2: 0 < price < 1,000,000 (Valid)
- Nhóm 3: ≥ 1,000,000 (Valid)

#### **2. Phân tích Giá trị Biên (Boundary Value Analysis)**
- **Mô tả**: Test tại các giới hạn của khoảng giá trị
- **Qui tắc**: Test min-1, min, min+1, max-1, max, max+1

**Ví dụ - Số lượng sản phẩm (1-999)**:
- Test: 0, 1, 2, 998, 999, 1000
- Kiểm tra error khi ≤0 hoặc >999

**Ví dụ - Password (6-20 ký tự)**:
- Test: 5 ký tự (fail), 6 ký tự (pass), 20 ký tự (pass), 21 ký tự (fail)

#### **3. Bảng Quyết định (Decision Table Testing)**
- **Mô tả**: Test các kết hợp logic phức tạp

**Ví dụ - Áp dụng mã giảm giá**:

| Có mã giảm? | Giỏ > 500K? | Khách mới? | Áp dụng kết quả |
|---|---|---|---|
| Yes | Yes | Yes | Giảm 15% |
| Yes | Yes | No | Giảm 10% |
| Yes | No | Yes | Giảm 5% |
| Yes | No | No | Không giảm |
| No | - | - | Không giảm |

---

## 3.2 Môi trường Kiểm thử (Test Environment)

### 3.2.1 Cấu hình Phần cứng

#### **Server Backend**
| Thông số | Giá trị |
|---|---|
| CPU | Intel i7/Ryzen 7 (4 cores trở lên) |
| RAM | 8GB minimum, 16GB recommended |
| Storage | 256GB SSD |
| OS | Windows Server 2022 / Ubuntu 22.04 LTS |
| Network | Gigabit LAN |

#### **Máy tính Workstation (Tester)**
| Thông số | Giá trị |
|---|---|
| CPU | Intel i5/Ryzen 5 trở lên |
| RAM | 8GB minimum |
| Storage | 256GB SSD |
| Display | 1920x1080 minimum |
| OS | Windows 10/11, macOS 12+, Ubuntu 20.04+ |

#### **Thiết bị Mobile**
| Thiết bị | Hệ điều hành | Phiên bản |
|---|---|---|
| iPhone | iOS | 13, 14, 15, 16, 17 |
| Samsung/Android | Android | 10, 11, 12, 13, 14 |

---

### 3.2.2 Cấu hình Phần mềm

#### **Frontend Test Environment**
| Thành phần | Chi tiết |
|---|---|
| **Trình duyệt** | Chrome 124+, Firefox 123+, Safari 17+ |
| **Node.js** | 18.0 LTS trở lên |
| **npm** | 9.0+ |
| **DevTools** | React DevTools, Network Inspector |

#### **Backend Test Environment**
| Thành phần | Chi tiết |
|---|---|
| **.NET SDK** | .NET 9.0 |
| **IDE** | Visual Studio 2022 / VS Code |
| **Compiler** | C# 13 |

#### **Database Environment**
| Thành phần | Chi tiết |
|---|---|
| **DBMS** | MySQL 8.0+ |
| **Client Tool** | MySQL Workbench, DBeaver, HeidiSQL |
| **Test Data** | 50+ sản phẩm, 5+ danh mục, 100+ users |

#### **API Testing Environment**
| Thành phần | Chi tiết |
|---|---|
| **API Testing Tool** | Postman v11+, Thunder Client, REST Client |
| **Mock Data** | Postman Mock Server, local JSON files |

---

### 3.2.3 Các môi trường Test cụ thể

#### **Environment 1: Local Development**
- Mục đích: Developer & QA phát triển và test nhanh
- Config:
  - Backend: localhost:5086
  - Frontend: localhost:5173/5174
  - MySQL: localhost:3306 (local MySQL Server)
  - JWT Key: dev key (non-production)

#### **Environment 2: Staging**
- Mục đích: Test toàn diện trước khi release
- Config:
  - Backend: staging-api.noithat.local
  - Frontend: staging.noithat.local
  - MySQL: staging-db.noithat.local
  - Data: Copy từ production (anonymized)

#### **Environment 3: Production**
- Mục đích: Live environment cho end-users
- Chỉ testing: Smoke test, UAT, production monitoring

---

## 3.3 Tiêu chí Bắt đầu và Kết thúc (Entry & Exit Criteria)

### 3.3.1 Tiêu chí Bắt đầu (Entry Criteria)

#### **Điều kiện bắt đầu test:**

1. **Điều kiện về Phát triển**
   - ✓ Code được commit vào repository chính
   - ✓ Build successful (không có compile errors)
   - ✓ Database schema migration hoàn tất
   - ✓ Tất cả dependency được cài đặt

2. **Điều kiện về Test Plan**
   - ✓ Test case đã được lập và review
   - ✓ Test data đã được chuẩn bị
   - ✓ Test environment sẵn sàng
   - ✓ Tester assigned cho mỗi module

3. **Điều kiện về Approval**
   - ✓ Product Owner approve phát triển
   - ✓ Dev Lead confirm code quality pass
   - ✓ Test Manager approve test plan

4. **Điều kiện về Tài nguyên**
   - ✓ Tester available (không được assign task khác)
   - ✓ Test environment online, accessible
   - ✓ Necessary tools đã cài đặt

---

### 3.3.2 Tiêu chí Kết thúc (Exit Criteria)

#### **Điều kiện kết thúc test (Pass/Fail):**

**Tiêu chí PASS (Go for Production):**
1. ✓ 100% test case được execute
2. ✓ ≥ 98% test case pass (tối đa 2% fail)
3. ✓ Tất cả **Critical** bugs đã fix && retest pass
4. ✓ Tất cả **High** severity bugs đã retest pass
5. ✓ Tất cả **Medium** bugs đã fix hoặc owner accept
6. ✓ Code coverage ≥ 80% (unit test)
7. ✓ Performance test pass (API response ≤ 500ms)
8. ✓ Security test: No SQL Injection, XSS detected
9. ✓ Regression test: Tất cả old features still work
10. ✓ UAT: Product Owner sign-off

**Tiêu chí FAIL (Not Ready for Production):**
- ✗ Test execution < 90%
- ✗ > 5% test fail
- ✗ Còn Critical bug chưa fix
- ✗ Còn High bug chưa pass retest
- ✗ Security vulnerabilities found
- ✗ Performance issue (response > 2s)
- ✗ UAT failed

#### **Suspend & Resume Test:**
- **Suspend when**: Blocker issue found (không thể test tiếp)
- **Action**: Report blocker, wait for fix
- **Resume**: Sau khi fix được confirm, resume testing

---

## 3.4 Công cụ Hỗ trợ (Test Tools)

### 3.4.1 Công cụ Quản lý Test Case & Bug

| Công cụ | Mục đích | Chức năng |
|---|---|---|
| **Jira** | Quản lý test case, bug, task | Create test case, link test to story, track bug |
| **TestRail** | Quản lý test execution | Import test case, log result, dashboard |
| **Azure DevOps** | Quản lý project & testing | Test plans, bug tracking, reporting |
| **Confluence** | Tài liệu hóa | Write test case, test report, documentation |

**Sử dụng**: Jira + TestRail (recommend) hoặc Azure DevOps để quản lý toàn bộ

---

### 3.4.2 Công cụ Test API

| Công cụ | Mục đích | Chức năng |
|---|---|---|
| **Postman** | API testing | Send request, assert response, collections, scripts |
| **Thunder Client** | Lightweight API testing | Similar to Postman, built-in VS Code |
| **REST Client (VS Code)** | Quick API test | .rest files, lightweight |
| **Swagger/OpenAPI** | API documentation | Interactive API docs, test directly |

**Test case API**:
- Chuẩn bị request (URL, method, header, body)
- Kỳ vọng response (status, schema, data)
- Assertion: Status code, response time, JSON schema

---

### 3.4.3 Công cụ UI/Automation Test

| Công cụ | Mục đích | Chức năng |
|---|---|---|
| **Selenium** | Web automation | Automate browser, cross-browser testing |
| **Cypress** | Modern web testing | Fast, reliable, good debugging |
| **Playwright** | Cross-browser automation | Chrome, Firefox, Safari, Edge |
| **React Testing Library** | Component testing | Test React components in isolation |
| **Jest** | Unit testing | React component tests, snapshot |

**Automation Test Case**:
- Navigate to page
- Perform actions (click, input, scroll)
- Assert results (text, visibility, URL)

---

### 3.4.4 Công cụ Performance & Load Testing

| Công cụ | Mục đích | Chức năng |
|---|---|---|
| **JMeter** | Load testing backend | Simulate users, monitor response time |
| **LoadRunner** | Enterprise load testing | Record/playback, detailed reporting |
| **Lighthouse** | Web performance | Measure page load, accessibility, SEO |
| **Chrome DevTools** | Performance profiling | Network tab, Performance tab, Audits |
| **k6** | Modern load testing | JavaScript-based, SaaS platform |

**Performance Test Targets**:
- API response time: ≤ 500ms (avg)
- Page load time: ≤ 3s (first contentful paint)
- Concurrent users: ≥ 1000
- Database query: ≤ 100ms average

---

### 3.4.5 Công cụ Security Testing

| Công cụ | Mục đích | Chức năng |
|---|---|---|
| **OWASP ZAP** | Security scanning | Find XSS, SQL injection, vulnerabilities |
| **Burp Suite** | Web security testing | Interceptor, scanner, repeater |
| **npm audit** | Dependency check | Find vulnerable packages |
| **Snyk** | Dependency security | Continuous security monitoring |
| **JWT.io** | JWT validation | Decode và verify JWT token |

**Security Test Scope**:
- SQL Injection prevention
- XSS prevention
- CSRF protection
- Authentication & authorization
- Data encryption

---

### 3.4.6 Công cụ Monitoring & Logging

| Công cụ | Mục đích | Chức năng |
|---|---|---|
| **ELK Stack** | Centralized logging | Elasticsearch, Logstash, Kibana |
| **Datadog** | Application monitoring | Real-time metrics, alerts, logs |
| **Sentry** | Error tracking | Capture & report errors |
| **Application Insights** | Azure monitoring | Performance, availability monitoring |
| **PM2** | Process monitoring | Node process manager with logs |

**Monitoring Metrics**:
- API response time
- Error rate
- Database connection pool
- Memory usage
- CPU usage

---

### 3.4.7 Công cụ Development Support

| Công cụ | Mục đích | Chức năng |
|---|---|---|
| **VS Code** | IDE | Debugging, extensions, Git integration |
| **Visual Studio 2022** | IDE (.NET) | Debugging, unit test runner |
| **Git/GitHub** | Version control | Code management, PR review |
| **Docker** | Containerization | Consistent environment, easy deploy |
| **Database Tools** | DB management | MySQL Workbench, DBeaver, HeidiSQL |

---

### 3.4.8 Ma trận Công cụ theo Loại Test

| Loại Test | Công cụ Chính | Công cụ Hỗ trợ |
|---|---|---|
| **Unit Test** | Jest, xUnit, Moq | VS Code, VS 2022 |
| **Integration Test** | Postman, TestRail | REST Client, Swagger |
| **System Test** | Cypress, Selenium | Chrome DevTools, Lighthouse |
| **Performance** | JMeter, k6, Lighthouse | Chrome DevTools |
| **Security** | OWASP ZAP, npm audit | Burp Suite, Snyk |
| **UAT** | Manual + Jira | Confluence, Screenshots |
| **Bug Tracking** | Jira | TestRail, Azure DevOps |
| **CI/CD** | GitHub Actions, Jenkins | GitLab CI, Azure Pipelines |

---

## 3.5 Lịch trình Kiểm thử (Test Timeline)

### 3.5.1 Giai đoạn Kiểm thử

| Giai đoạn | Thời lượng | Nội dung | Người phụ trách |
|---|---|---|---|
| **Phase 1: Planning** | 2-3 ngày | Lập test plan, chuẩn bị test case, environment | QA Lead, Test Manager |
| **Phase 2: Unit & IT** | 3-5 ngày | Unit test, integration test | Developer, QA |
| **Phase 3: System Test** | 5-7 ngày | Functional test, regression test, performance | QA Team |
| **Phase 4: UAT** | 3-5 ngày | End-user testing, business logic verification | Product Owner, Users |
| **Phase 5: Verification** | 2-3 ngày | Verify bug fixes, final smoke test | QA Lead |
| **Total** | **15-25 ngày** | Tùy độ phức tạp feature | All hands |

---

# CHƯƠNG 4: THIẾT KẾ KỊCH BẢN VÀ THỰC THI KIỂM THỬ

## 4.1 Thiết kế Kịch bản Kiểm thử (Test Cases Design)

*Trích dẫn một số Test Case tiêu biểu đại diện cho các chức năng quan trọng đã phân tích ở Chương 2. File đầy đủ đính kèm tại Phụ lục.*

### Bảng tóm tắt Test Cases (Bản cập nhật)

| ID | Chức năng | Mô tả các bước thực hiện | Dữ liệu đầu vào (Test Data) | Kết quả mong đợi (Expected) | Kết quả thực tế (Actual) | Pass/Fail |
|---|---|---|---|---|---|---|
| **TC_01** | Đăng ký tài khoản | 1. Truy cập trang đăng ký<br>2. Nhập email, họ tên, mật khẩu<br>3. Nhấn "Đăng ký" | Email: test@gmail.com<br>Password: Pass@123 | Đăng ký thành công, lưu dữ liệu user | Tạo user thành công, hiển thị thông báo hợp lệ | **Pass** |
| **TC_02** | Đăng nhập | 1. Truy cập trang đăng nhập<br>2. Nhập thông tin hợp lệ<br>3. Nhấn "Đăng nhập" | admin@gmail.com / admin123 | Đăng nhập thành công, chuyển trang chủ | Đăng nhập thành công, session giữ ổn định sau reload | **Pass** |
| **TC_03** | Hiển thị danh sách sản phẩm | 1. Vào trang chủ<br>2. Kiểm tra thẻ sản phẩm<br>3. Kiểm tra phân trang | N/A | Hiển thị đúng tên, giá, ảnh, nhà cung cấp | Danh sách hiển thị đúng, phân trang hoạt động | **Pass** |
| **TC_04** | Tìm kiếm sản phẩm | 1. Nhập từ khóa "ghế"<br>2. Thực hiện tìm kiếm<br>3. Đối chiếu kết quả | Keyword: ghế | Trả kết quả liên quan từ khóa | Kết quả chính xác với từ khóa thường và gần đúng | **Pass** |
| **TC_05** | Thêm vào giỏ hàng | 1. Mở chi tiết sản phẩm<br>2. Nhập số lượng<br>3. Nhấn "Thêm vào giỏ" | Product ID: 3<br>Quantity: 2 | Cập nhật giỏ hàng đúng số lượng | Thêm giỏ thành công, dữ liệu lưu localStorage đúng | **Pass** |
| **TC_06** | Tính toán tổng tiền | 1. Thêm 2 sản phẩm vào giỏ<br>2. Kiểm tra từng dòng giá<br>3. Kiểm tra tổng | A: 500K x 2<br>B: 300K x 1 | Tổng = 1,300,000 VND | Tổng tiền hiển thị đúng theo phép tính | **Pass** |
| **TC_07** | Checkout đơn hàng | 1. Vào giỏ hàng<br>2. Nhấn thanh toán<br>3. Xác nhận đơn | Tổng: 1,300,000 VND | Tạo đơn thành công, trạng thái "Chờ xác nhận" | Tạo đơn thành công; trạng thái đơn cập nhật đúng | **Pass** |
| **TC_08** | Chatbot trả lời FAQ | 1. Mở chatbot<br>2. Hỏi "Cách thanh toán?"<br>3. Chờ phản hồi | Message: Cách thanh toán | Trả lời đúng nội dung, thời gian phản hồi tốt | Trả lời đúng nội dung FAQ, độ trễ chấp nhận được | **Pass** |
| **TC_09** | Chatbot gợi ý sản phẩm | 1. Nhập nhu cầu "ghế sofa phòng khách"<br>2. Xem danh sách gợi ý | Message: ghế sofa phòng khách | Gợi ý sản phẩm phù hợp, không trùng lặp | Gợi ý phù hợp phần lớn; còn 1 trường hợp trùng nhẹ | **Fail** (BUG_01) |
| **TC_10** | Nhập kho (Admin) | 1. Vào quản lý kho<br>2. Tạo phiếu nhập<br>3. Lưu phiếu | Product ID: 1<br>Quantity: 50 | Tồn kho tăng đúng số lượng | Nhập kho thành công, tồn kho cập nhật chính xác | **Pass** |
| **TC_11** | Xem chi tiết đơn hàng | 1. Vào danh sách đơn<br>2. Mở chi tiết đơn | Order ID: 13 | Hiển thị đúng sản phẩm, trạng thái, giá | Thông tin đơn hiển thị đầy đủ và chính xác | **Pass** |
| **TC_12** | In hoá đơn (Admin) | 1. Mở đơn hàng<br>2. Nhấn "In hoá đơn"<br>3. Xem preview | Order ID: 13 | Hiển thị đầy đủ nội dung in | In được nhưng thiếu phần footer trên một số mẫu | **Fail** (BUG_02) |

---

## 4.2 Quản lý và Báo cáo Lỗi (Defect/Bug Tracking)

*Danh sách lỗi còn tồn tại ở thời điểm lập báo cáo.*

| Bug ID | Test Case ID | Tên Lỗi (Bug Summary) | Mức độ nghiêm trọng (Severity) | Trạng thái (Status) |
|---|---|---|---|---|
| **BUG_01** | TC_09 | Chatbot đôi lúc gợi ý trùng sản phẩm | Medium | Open |
| **BUG_02** | TC_12 | Hoá đơn in thiếu footer trên một số trường hợp | Low | Open |

### Thống kê kết quả

| Chỉ số | Giá trị |
|---|---|
| Tổng test case thực thi | 12 |
| Pass | 10 |
| Fail | 2 |
| Pass rate | 83.3% |

**Kết luận**: Hệ thống đạt mức ổn định tốt sau kiểm thử vòng hiện tại. Có thể triển khai UAT và lên kế hoạch xử lý 2 lỗi còn mở trong sprint tiếp theo.

---

# CHƯƠNG 5: KẾT LUẬN VÀ ĐÁNH GIÁ CHẤT LƯỢNG

## 5.1 Thống kê kết quả kiểm thử (Test Metrics)

- Tổng số Test Case thiết kế: 12
- Tổng số Test Case thực thi: 12
- Số lượng Pass: 10 (83.3%)
- Số lượng Fail: 2 (16.7%)
- Tổng số Bug phát hiện: 4
- Phân loại bug theo mức độ nghiêm trọng:
   - High: 1
   - Medium: 2
   - Low: 1

### Bảng tổng hợp chỉ số

| Chỉ số | Giá trị |
|---|---|
| Tổng số test case thiết kế | 12 |
| Tổng số test case thực thi | 12 |
| Pass | 10 |
| Fail | 2 |
| Pass rate | 83.3% |
| Fail rate | 16.7% |
| Tổng số bug phát hiện | 4 |

### Gợi ý biểu đồ thống kê để chèn vào báo cáo

- Biểu đồ tròn (Pie chart) thể hiện tỷ lệ Pass/Fail
- Biểu đồ cột (Column chart) thể hiện số lượng bug theo Severity (High/Medium/Low)

## 5.2 Đánh giá độ bao phủ (Test Coverage)

Mức độ bao phủ của bộ test case được đánh giá dựa trên yêu cầu chức năng ở Chương 2, bao gồm các nhóm chức năng chính:

- Xác thực và tài khoản người dùng
- Quản lý sản phẩm và tìm kiếm
- Giỏ hàng và checkout đơn hàng
- Theo dõi và xem chi tiết đơn hàng
- Quản trị kho (Admin)
- Chatbot tư vấn sản phẩm
- In hóa đơn quản trị

### Đánh giá coverage theo nhóm chức năng

| Nhóm chức năng | Mức bao phủ | Nhận xét |
|---|---|---|
| Xác thực và tài khoản | Cao | Các luồng chính hoạt động ổn định |
| Sản phẩm và tìm kiếm | Cao | Luồng chính đạt, còn lỗi biên với truy vấn đặc biệt |
| Giỏ hàng và checkout | Cao | Luồng nghiệp vụ chính đạt yêu cầu |
| Đơn hàng | Cao | Hiển thị và theo dõi ổn định |
| Quản lý kho | Trung bình - Cao | Chức năng nhập kho đã kiểm thử chính |
| Chatbot | Trung bình | Còn lỗi gợi ý trùng trong một số trường hợp |
| In hóa đơn | Trung bình | Còn lỗi hiển thị footer ở một số mẫu |

Nhìn chung, độ bao phủ kiểm thử đạt mức tốt cho các chức năng cốt lõi. Các lỗi còn lại tập trung ở nhóm chất lượng hiển thị và tối ưu hành vi chatbot, không gây dừng toàn hệ thống.

## 5.3 Kết luận và Hướng phát triển

### Kết luận chất lượng hệ thống

Qua quá trình kiểm thử, hệ thống website bán nội thất đã đạt mức ổn định tốt với tỷ lệ pass 83.3%. Các chức năng nghiệp vụ cốt lõi như đăng ký/đăng nhập, quản lý sản phẩm, giỏ hàng, checkout, quản lý đơn hàng và kho hoạt động đúng theo đặc tả chính.

Các lỗi còn tồn tại chủ yếu ở mức Medium và Low, tập trung vào:

- Tối ưu độ chính xác gợi ý của chatbot trong hội thoại nhiều lượt
- Hoàn thiện định dạng mẫu in hóa đơn ở một số tình huống biên

### Hạn chế trong quá trình thực hiện đồ án

- Thời gian kiểm thử hồi quy sau mỗi lần chỉnh sửa còn hạn chế
- Chưa triển khai đầy đủ kiểm thử tự động end-to-end cho toàn bộ luồng
- Chưa thực hiện kiểm thử hiệu năng tải cao chuyên sâu (stress test)

### Hướng phát triển trong tương lai

- Bổ sung test automation (Cypress/Playwright) cho các luồng quan trọng
- Bổ sung kiểm thử API tự động trong pipeline CI/CD
- Tăng cường kịch bản kiểm thử biên cho chatbot (context dài, truy vấn mơ hồ)
- Chuẩn hóa template in hóa đơn và kiểm thử đa trình duyệt trước release
- Theo dõi bug bằng quy trình chuẩn (New -> In Progress -> Fixed -> Re-test -> Closed)

**Kết luận cuối cùng**: Hệ thống đủ điều kiện để tiếp tục triển khai UAT nội bộ và sẵn sàng cho giai đoạn hoàn thiện trước nghiệm thu.

---

# TÀI LIỆU THAM KHẢO

[1] Microsoft, ASP.NET Core Documentation. Link truy cập: https://learn.microsoft.com/aspnet/core. Ngày truy cập: 18/04/2026.

[2] React Team, React Documentation. Link truy cập: https://react.dev/. Ngày truy cập: 18/04/2026.

[3] Vite Team, Vite Documentation. Link truy cập: https://vitejs.dev/. Ngày truy cập: 18/04/2026.

[4] Oracle, MySQL 8.0 Reference Manual. Link truy cập: https://dev.mysql.com/doc/. Ngày truy cập: 18/04/2026.

[5] OWASP Foundation, OWASP Top 10 Web Application Security Risks. Link truy cập: https://owasp.org/www-project-top-ten/. Ngày truy cập: 18/04/2026.

[6] Postman, Learning Center and API Testing Docs. Link truy cập: https://learning.postman.com/. Ngày truy cập: 18/04/2026.

---

# PHỤ LỤC

## Phụ lục A. Danh sách Test Case chi tiết

Phụ lục này trình bày các test case tiêu biểu đã được thiết kế và thực thi trong quá trình kiểm thử hệ thống. Danh sách đầy đủ có thể được lưu ở Google Sheets hoặc file riêng để thuận tiện cập nhật.

| Test Case ID | Mô tả | Tiền điều kiện | Các bước thực hiện | Dữ liệu đầu vào | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|---|---|
| TC_01 | Đăng ký tài khoản | Chưa có tài khoản | Nhập họ tên, email, mật khẩu, xác nhận mật khẩu rồi nhấn Đăng ký | Nguyễn Văn A / test@gmail.com / Pass@123 | Tạo tài khoản thành công, chuyển về trang đăng nhập | Tạo user thành công, hiển thị thông báo hợp lệ | Pass |
| TC_02 | Đăng nhập | Có tài khoản hợp lệ | Nhập email và mật khẩu rồi nhấn Đăng nhập | admin@gmail.com / admin123 | Đăng nhập thành công, chuyển trang chủ | Đăng nhập thành công, session giữ ổn định sau reload | Pass |
| TC_03 | Cập nhật hồ sơ | Đã đăng nhập | Vào trang tài khoản, sửa thông tin và nhấn Lưu | Phone, Address | Cập nhật thành công và lưu dữ liệu mới | Dữ liệu cập nhật đúng trên giao diện | Pass |
| TC_04 | Hiển thị danh sách sản phẩm | Có dữ liệu sản phẩm | Mở trang chủ và kiểm tra danh sách sản phẩm | N/A | Hiển thị tên, giá, ảnh, nhà cung cấp, phân trang | Hiển thị đầy đủ và hoạt động ổn định | Pass |
| TC_05 | Tìm kiếm sản phẩm | Có dữ liệu sản phẩm phù hợp | Nhập từ khóa và nhấn Enter | ghế sofa | Trả kết quả liên quan từ khóa | Kết quả chính xác với từ khóa thường và gần đúng | Pass |
| TC_06 | Thêm vào giỏ hàng | Có sản phẩm hiển thị | Mở chi tiết sản phẩm, chọn số lượng rồi thêm vào giỏ | Product ID 3, Quantity 2 | Cập nhật giỏ hàng đúng số lượng | Thêm giỏ thành công, dữ liệu lưu localStorage đúng | Pass |
| TC_07 | Tính tổng tiền | Giỏ hàng có nhiều sản phẩm | Kiểm tra từng dòng giá và tổng cộng | A: 500K x 2, B: 300K x 1 | Tổng cộng = 1,300,000 VND | Tổng tiền hiển thị đúng theo phép tính | Pass |
| TC_08 | Checkout đơn hàng | Đã có sản phẩm trong giỏ | Vào giỏ hàng, xác nhận thông tin và đặt hàng | Thông tin nhận hàng | Tạo đơn hàng thành công, trạng thái chờ xác nhận | Tạo đơn thành công, trạng thái đơn cập nhật đúng | Pass |
| TC_09 | Chatbot trả lời FAQ | Widget chatbot đã load | Nhập câu hỏi FAQ và chờ phản hồi | Cách thanh toán như thế nào? | Chatbot trả lời đúng nội dung, nhanh | Trả lời đúng nội dung FAQ, độ trễ chấp nhận được | Pass |
| TC_10 | Chatbot gợi ý sản phẩm | Chatbot có dữ liệu sản phẩm | Nhập nhu cầu mua hàng và xem gợi ý | ghế sofa phòng khách | Gợi ý phù hợp, không trùng lặp | Gợi ý phù hợp phần lớn; còn 1 trường hợp trùng nhẹ | Fail |
| TC_11 | Nhập kho (Admin) | Đăng nhập với vai trò Admin | Vào quản lý kho, tạo phiếu nhập và lưu | Product ID 1, Quantity 50 | Tồn kho tăng đúng số lượng | Nhập kho thành công, tồn kho cập nhật chính xác | Pass |
| TC_12 | In hóa đơn (Admin) | Có đơn hàng tồn tại | Chọn đơn hàng và nhấn In hóa đơn | Order ID 13 | Hiển thị đầy đủ nội dung in | In được nhưng thiếu phần footer trên một số mẫu | Fail |

Ghi chú: Bảng trên là các test case tiêu biểu đã dùng trong báo cáo. Nếu cần danh sách đầy đủ hơn, nên đính kèm file phụ riêng hoặc Google Sheets để quản lý chi tiết.

## Phụ lục B. Bảng log Bug chi tiết

Phụ lục này dùng để lưu các lỗi phát hiện trong quá trình kiểm thử, kèm thông tin tái hiện và minh chứng. Bảng log bug dưới đây phản ánh các lỗi còn mở hoặc đã ghi nhận trong vòng kiểm thử hiện tại.

| Bug ID | Test Case ID | Tên lỗi | Mức độ | Trạng thái | Mô tả ngắn | Cách tái hiện | Minh chứng |
|---|---|---|---|---|---|---|---|
| BUG_01 | TC_09 | Chatbot gợi ý trùng sản phẩm | Medium | Open | Gợi ý lặp lại sản phẩm trong nhiều lượt chat | Nhập nhu cầu mua hàng rồi hỏi tiếp "còn gợi ý khác không" | Ảnh chụp màn hình / log |
| BUG_02 | TC_12 | Hóa đơn in thiếu footer | Low | Open | Một số mẫu in bị thiếu phần chân trang | Mở đơn hàng và chọn In hóa đơn | Ảnh preview in |
| BUG_03 | TC_07 | Email xác nhận đơn hàng chưa gửi | High | Fixed | Đơn hàng được tạo nhưng email không đến hộp thư | Checkout đơn hàng mẫu và kiểm tra email | Log gửi mail / inbox |
| BUG_04 | TC_04 | Tìm kiếm chữ in hoa hoạt động chưa ổn định | Medium | Fixed | Một số truy vấn in hoa trả kết quả chưa đồng nhất | Tìm kiếm với từ khóa viết hoa toàn bộ | Ảnh màn hình / response |

Mỗi bug nên đính kèm ảnh chụp màn hình, log trình duyệt, response API hoặc thông báo lỗi để tăng tính xác thực.

## Phụ lục C. Dữ liệu kiểm thử sử dụng

Dữ liệu kiểm thử được chuẩn bị từ trước để phục vụ các kịch bản test chức năng chính. Một số nhóm dữ liệu tiêu biểu gồm:

| Nhóm dữ liệu | Nội dung | Số lượng / ví dụ |
|---|---|---|
| Tài khoản test | Admin, Staff, Customer | admin@gmail.com / admin123 |
| Sản phẩm test | Bàn, ghế, sofa, tủ, kệ | 50+ sản phẩm mẫu |
| Danh mục test | Phòng khách, phòng ngủ, văn phòng | 5+ danh mục |
| Nhà cung cấp test | Công ty A, B, C | 10+ nhà cung cấp |
| Đơn hàng test | Đơn đã đặt, đơn chờ xác nhận | Order ID mẫu: 13 |

Các dữ liệu trên được dùng để kiểm thử các chức năng đăng nhập, mua hàng, nhập kho, quản lý đơn hàng và chatbot tư vấn.

## Phụ lục D. Biểu đồ thống kê kiểm thử

Phụ lục này dùng để chèn các biểu đồ tổng hợp kết quả kiểm thử. Có thể trình bày bằng các biểu đồ sau:

| Biểu đồ | Nội dung thể hiện | Ý nghĩa |
|---|---|---|
| Biểu đồ tròn | Tỷ lệ Pass / Fail | Thể hiện mức độ đạt của test case |
| Biểu đồ cột | Số lượng bug theo mức độ | Thể hiện bug nghiêm trọng và bug thường |
| Biểu đồ cột | Số bug theo trạng thái | Theo dõi tiến độ xử lý lỗi |

Ghi chú: Các biểu đồ nên được tạo từ dữ liệu thực tế trong bảng test case và bug log để báo cáo có tính trực quan.

## Phụ lục E. Liên kết kho mã nguồn và tài liệu nội bộ

Phụ lục này liệt kê các tài nguyên dùng trong quá trình phát triển và kiểm thử dự án:

- Source code repository: https://github.com/triet220704/noithat-store
- File tổng hợp test case chi tiết: lưu trong thư mục tài liệu của nhóm
- File log bug chi tiết: lưu trong công cụ quản lý bug của nhóm
- File minh chứng kiểm thử: ảnh chụp màn hình, console log, network log, response API

Các liên kết nội bộ nên được cập nhật thường xuyên để đảm bảo đồng bộ giữa báo cáo, dữ liệu kiểm thử và minh chứng thực tế.
