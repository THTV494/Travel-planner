# Travel Planner

Web app kế hoạch du lịch cho cả gia đình. Mở trên iPhone bằng Safari → Chia sẻ → **Thêm vào MH chính**.

- Lịch trình theo ngày, bản đồ địa điểm, ngân sách & chi tiêu, đồ cần mang, vé máy bay, đặt phòng
- Đếm ngược đến giờ bay, thời tiết (Open-Meteo), Tiếng Việt / English
- Dùng được khi không có mạng (lưu trên máy, tự đồng bộ khi có mạng)
- Nhóm gia đình: dùng chung chuyến đi trên nhiều iPhone, xem vị trí thành viên (khi họ đang mở app)

Dữ liệu chung lưu ở Supabase (`supabase/schema.sql`), phân quyền theo nhóm gia đình. Không cần bước build: chỉ là file tĩnh, đăng bằng GitHub Pages.
