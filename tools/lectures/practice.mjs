import { practice } from "../../src/practice.ts";
import fs from "node:fs";
const tips = [
  "Thử lấy một hàng ra khỏi bảng. Nếu mất đơn vị hay tên cột, đoạn đã bị cắt quá ngắn.",
  "Từ khóa giữ mã sản phẩm, véc tơ bắt ý nghĩa, bộ chấm lại đọc kỹ từng cặp.",
  "Mơ hồ thì làm rõ, nhiều ý thì tách, nhiều cách gọi thì mở rộng.",
  "Quyền đi theo người đọc và tài liệu. Bộ lọc phải có hiệu lực trước khi mô hình thấy dữ liệu.",
  "Nhớ hai mẫu số. Độ phủ chia cho tất cả mục đúng. Độ chính xác chia cho số mục đã lấy.",
  "Hãy xếp hành lý. Chừa chỗ cho câu trả lời trước rồi mới thêm bằng chứng.",
  "Lần ngược từ câu trả lời về đoạn trích, chỉ mục rồi nguồn gốc.",
  "Hỏi xem dữ kiện đã có chưa, nếu thiếu thì cần tra một lần hay nhiều lần phụ thuộc nhau.",
  "Vẽ mũi tên từ đầu ra bước trước tới đầu vào bước sau để thấy nơi có thể chạy song song.",
  "Mỗi vòng phải lấp một khoảng trống. Không có thông tin mới thì đổi hướng hoặc dừng.",
  "Mỗi nhận định cần một địa chỉ và một câu thực sự chứng minh nó.",
  "Thử hỏi điều tài liệu cố ý bỏ trống. Câu trả lời tốt phải biết giới hạn.",
  "Tách vai khi cần tách kỹ năng hay quyền hạn. Đo lại thời gian và chi phí sau khi tách.",
  "Hãy hình dung người phân luồng, quản lý, người lập kế hoạch và nhóm đồng cấp.",
  "Nếu bỏ kết quả bước trước mà vẫn làm được bước sau, hai bước có thể độc lập.",
  "Hai người cùng sửa một ô cần quy tắc gộp, nếu không kết quả sau có thể đè mất kết quả trước.",
  "Lưu cả vị trí và biên nhận. Khi phục hồi, đừng gửi lại một đơn đã được xác nhận.",
  "Đặt ba đồng hồ cho số lượt, thời gian và chi phí. Kiểm tra tiến triển ở mỗi lượt.",
  "Khi hai nguồn bất đồng, xem ngày hiệu lực và thẩm quyền trước khi kết luận.",
];
const rows = [
  "19-01|Bộ phỏng vấn này dẫn bạn từ một kho tài liệu thô đến hệ thống nhiều tác tử có thể kiểm chứng kết quả. Ta bắt đầu với chia đoạn, xếp hạng và đo chất lượng truy xuất. Tiếp theo là lập kế hoạch, thu thập bằng chứng, điều phối và phục hồi khi lỗi. Với mỗi tình huống, hãy thử nói trước cách thiết kế rồi so với lời giải.|Trình bày theo thứ tự yêu cầu, lựa chọn, đánh đổi và cách kiểm chứng.",
];
for (const [k, q, a] of practice)
  if (k.startsWith("19-"))
    rows.push(k + "|" + q + " " + a + "|" + tips[Number(k.slice(-2)) - 2]);
rows.push(
  "04-01|" +
    practice
      .filter(([k]) => k === "04-01")
      .map(([, q, a]) => q + " " + a)
      .join(" ") +
    " Ví dụ, một nhóm có thể chia vai tìm tài liệu, viết và kiểm chứng. Hãy xác định rõ dữ liệu chuyển giữa các vai, quyền dùng công cụ và điều kiện dừng.|Nhớ bốn cách làm việc. Quan sát rồi hành động, lên kế hoạch rồi làm, tự kiểm và sửa, hoặc chia vai phối hợp.",
);
fs.writeFileSync("tools/lectures/scripts/agent.txt", rows.join("\n"));
