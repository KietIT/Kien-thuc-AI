// Edited spoken practice prompts linked to the corresponding scans.
export const practice: [string, string, string][] = [
  [
    "00-02",
    "Generative AI khác mô hình phân biệt ở điểm nào?",
    "Mô hình phân biệt học ranh giới hoặc xác suất nhãn khi biết đầu vào. Mô hình tạo sinh học phân phối dữ liệu để lấy mẫu mới. Ví dụ, phân loại một email là spam khác với viết một email theo yêu cầu.",
  ],
  [
    "00-03",
    "Một LLM sinh văn bản như thế nào?",
    "Mô hình nhận chuỗi token làm ngữ cảnh và dự đoán phân phối của token kế tiếp. Hệ thống chọn một token, thêm nó vào chuỗi rồi lặp lại cho đến khi gặp điều kiện dừng.",
  ],
  [
    "00-04",
    "Vì sao Transformer cần thông tin vị trí?",
    "Self-attention thuần túy không tự biết vị trí của từng token trong câu. Thông tin vị trí giúp mô hình phân biệt thứ tự và quan hệ giữa các token, chẳng hạn khi đổi chỗ chủ ngữ và tân ngữ.",
  ],
  [
    "00-05",
    "Khi nào bạn dùng prompt chaining?",
    "Khi tác vụ có các bước với tiêu chí kiểm tra riêng. Ví dụ, trích xuất yêu cầu, kiểm tra các trường thiếu rồi mới viết đề xuất. Cần tính cả độ trễ và khả năng lỗi ở bước đầu lan sang bước sau.",
  ],
  [
    "00-06",
    "Vì sao ứng dụng tìm kiếm ngữ nghĩa cần chỉ mục vector?",
    "Embedding biểu diễn nội dung bằng vector. Nếu so với toàn bộ kho quá chậm, ta lập chỉ mục để tìm gần đúng các láng giềng gần nhất. Đo cả recall và độ trễ trên dữ liệu thật trước khi chọn cấu hình.",
  ],
  [
    "00-09",
    "Full fine-tuning khác gì so với LoRA?",
    "Full fine-tuning cập nhật toàn bộ trọng số. LoRA thường giữ nguyên trọng số gốc và học phần cập nhật hạng thấp ở một số lớp. Cách thứ hai giảm bộ nhớ cho gradient và trạng thái bộ tối ưu.",
  ],
  [
    "00-13",
    "Bạn theo dõi những gì sau khi triển khai LLM?",
    "Theo dõi chất lượng trên bộ câu hỏi đại diện, lỗi, thời gian sinh token đầu tiên, độ trễ toàn bộ và chi phí mỗi yêu cầu. Gắn kết quả với phiên bản mô hình, prompt và dữ liệu để tìm nguyên nhân khi chất lượng giảm.",
  ],
  [
    "01-02",
    "Retriever và generator đảm nhận hai vai trò nào trong RAG?",
    "Retriever lấy các đoạn liên quan đến truy vấn. Generator dùng chúng làm ngữ cảnh để soạn câu trả lời. Nếu tài liệu đúng không xuất hiện trong top-k, hãy kiểm tra truy xuất trước khi chỉnh prompt.",
  ],
  [
    "01-03",
    "Khi nào nên chọn RAG thay cho fine-tuning?",
    "RAG phù hợp khi cần dẫn nguồn hoặc dữ liệu thay đổi thường xuyên. Fine-tuning hữu ích khi cần điều chỉnh hành vi, phong cách hay định dạng. Một hệ thống có thể kết hợp cả hai.",
  ],
  [
    "01-05",
    "Bạn chọn kích thước chunk bằng cách nào?",
    "Bắt đầu từ cấu trúc tài liệu và độ dài của một ý hoàn chỉnh. Đo khả năng tìm trúng bằng chứng và chất lượng câu trả lời khi thay đổi kích thước, phần chồng lấn và số đoạn được lấy.",
  ],
  [
    "01-08",
    "Vì sao nên kết hợp BM25 và tìm kiếm vector?",
    "BM25 hữu ích khi cần khớp từ khóa như mã sản phẩm. Vector có thể tìm được cách diễn đạt tương đương. Có thể hợp nhất theo thứ hạng để tránh cộng trực tiếp hai thang điểm khác nhau.",
  ],
  [
    "01-09",
    "Reranking giải quyết vấn đề gì?",
    "Bước truy xuất đầu ưu tiên lấy đủ ứng viên với chi phí thấp. Reranker chấm lại từng cặp truy vấn và tài liệu để đưa bằng chứng sát nhất lên đầu. Chi phí tăng theo số ứng viên.",
  ],
  [
    "01-15",
    "Làm sao tách lỗi truy xuất khỏi lỗi sinh trong RAG?",
    "Dùng bộ câu hỏi có bằng chứng chuẩn. Đo xem bằng chứng có nằm trong top-k rồi thử cung cấp trực tiếp bằng chứng chuẩn cho mô hình. Nếu vẫn sai, kiểm tra cách dựng prompt và sinh câu trả lời.",
  ],
  [
    "01-17",
    "Bạn sẽ giảm độ trễ của RAG từ đâu?",
    "Đo độ trễ từng bước và xem phân vị p95. Nếu truy xuất chậm, kiểm tra index và bộ lọc. Nếu sinh chậm, giảm ngữ cảnh dư thừa hoặc thử mô hình nhỏ hơn và đo lại chất lượng.",
  ],
  [
    "02-02",
    "Vertical scaling và horizontal scaling khác nhau thế nào?",
    "Scale up tăng tài nguyên cho một máy, thường dễ triển khai nhưng có giới hạn phần cứng. Scale out tăng số máy, đòi hỏi phân phối tải và cân nhắc nơi lưu trạng thái.",
  ],
  [
    "02-04",
    "Bạn ước tính lưu lượng yêu cầu cho một dịch vụ mới thế nào?",
    "Lấy số người dùng mỗi ngày nhân với số yêu cầu trung bình của mỗi người rồi chia 86.400 để có QPS trung bình. Ước tính riêng giờ cao điểm và đối chiếu bằng kiểm thử tải.",
  ],
  [
    "02-08",
    "Round robin có phù hợp khi thời gian xử lý khác nhau nhiều?",
    "Round robin chia đều lượt gửi. Nó có thể dồn nhiều việc chưa hoàn thành lên một máy. Khi thời lượng kết nối khác nhau, có thể thử least connections và kiểm tra mức sử dụng thực tế.",
  ],
  [
    "02-12",
    "Khi nào bạn chọn replication, khi nào chọn sharding?",
    "Replication tạo bản sao để tăng khả năng phục vụ đọc và tính sẵn sàng. Sharding chia dữ liệu để phân tán tải ghi và dung lượng. Cần xem xét độ trễ đồng bộ, khóa phân vùng và truy vấn xuyên shard.",
  ],
  [
    "02-14",
    "Mô tả luồng đọc với cache-aside.",
    "Ứng dụng kiểm tra cache trước. Nếu không có, nó đọc cơ sở dữ liệu, ghi kết quả vào cache với thời hạn phù hợp rồi trả về. Khi cập nhật, cần chiến lược xóa hoặc làm mới mục cũ.",
  ],
  [
    "02-16",
    "CAP buộc ta đánh đổi điều gì khi mạng bị phân vùng?",
    "Khi các nút không liên lạc được, hệ thống phải cân nhắc giữa duy trì tính nhất quán mạnh và trả lời mọi yêu cầu tại các nút còn hoạt động. Ví dụ, từ chối ghi có thể tránh để hai phía chấp nhận hai giá trị xung đột.",
  ],
  [
    "02-20",
    "Vì sao consumer cần xử lý idempotent?",
    "Một thông điệp có thể được giao lại nếu consumer đã xử lý xong nhưng chưa xác nhận. Lưu mã sự kiện cùng giao dịch cập nhật giúp lần xử lý lặp không tạo thêm tác dụng phụ.",
  ],
  [
    "03-02",
    "Lấy tên và lương của nhân viên phòng IT có lương trên 60.000.",
    "Dùng WHERE với hai điều kiện nối bằng AND.\nSELECT name, salary FROM employees WHERE dept = 'IT' AND salary > 60000;",
  ],
  [
    "03-03",
    "Sắp xếp nhân viên theo lương giảm dần. Nếu bằng lương, làm sao giữ thứ tự ổn định?",
    "Thêm khóa duy nhất làm tiêu chí sắp xếp tiếp theo.\nSELECT id, name, salary FROM employees ORDER BY salary DESC, id ASC;",
  ],
  [
    "03-04",
    "COUNT(*) khác COUNT(manager_id) như thế nào?",
    "COUNT(*) đếm tất cả các dòng, còn COUNT(manager_id) chỉ đếm dòng có manager_id khác NULL.\nSELECT COUNT(*), COUNT(manager_id) FROM employees;",
  ],
  [
    "03-05",
    "Lọc các phòng có ít nhất năm nhân viên bằng cách nào?",
    "GROUP BY tạo nhóm theo phòng. HAVING áp dụng điều kiện trên kết quả tổng hợp của mỗi nhóm.\nSELECT dept, COUNT(*) FROM employees GROUP BY dept HAVING COUNT(*) >= 5;",
  ],
  [
    "03-06",
    "Khi nào cần LEFT JOIN thay cho INNER JOIN?",
    "Khi phải giữ cả hàng bên trái không có đối tượng khớp. Ví dụ, để lấy danh sách tất cả phòng ban, kể cả phòng chưa có nhân viên, hãy đặt bảng phòng ban ở bên trái.",
  ],
  [
    "03-08",
    "Tìm nhân viên có lương cao hơn trung bình toàn công ty.",
    "Truy vấn con tính một giá trị trung bình. Truy vấn ngoài so sánh từng mức lương với giá trị đó.\nSELECT name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);",
  ],
  [
    "19-02",
    "Bạn chọn chiến lược chunking nào cho kho PDF, bảng, chính sách và tài liệu kỹ thuật dài?",
    "Tách PDF theo tiêu đề, mục và đoạn. Chuyển bảng thành văn bản có cấu trúc và giữ tiêu đề cột cùng các hàng liên quan. Giữ trọn mỗi quy tắc trong văn bản chính sách. Thử các mức kích thước và phần chồng lấn, gắn metadata về tài liệu, trang và mục rồi đánh giá bằng câu hỏi thật.",
  ],
  [
    "19-03",
    "Bạn kết hợp BM25, dense vector search và cross-encoder reranker như thế nào?",
    "Lấy hai danh sách ứng viên theo từ khóa và theo ngữ nghĩa. Hợp nhất theo thứ hạng, chẳng hạn dùng Reciprocal Rank Fusion. Dùng cross-encoder chấm từng cặp câu hỏi và đoạn văn rồi chọn các đoạn phù hợp nhất cho LLM.",
  ],
  [
    "19-04",
    "Bạn xử lý câu hỏi mơ hồ hoặc có nhiều ý định như thế nào?",
    "Xác định điểm chưa rõ, dùng ngữ cảnh để viết lại hoặc hỏi thêm người dùng. Tạo nhiều cách diễn đạt để tăng độ bao phủ. Tách câu hỏi nhiều ý thành các truy vấn con rồi hợp nhất bằng chứng.",
  ],
  [
    "19-05",
    "Làm sao kiểm soát quyền truy xuất trong trợ lý tri thức phục vụ nhiều tổ chức?",
    "Gắn mã tổ chức, nhóm, quyền đọc và mức nhạy cảm vào từng tài liệu. Dựng bộ lọc từ danh tính đã xác thực ở máy chủ, áp dụng khi truy xuất và kiểm tra quyền trước khi đưa nội dung vào prompt.",
  ],
  [
    "19-06",
    "Bạn đánh giá retriever bằng Recall@K, Precision@K, MRR và nDCG như thế nào?",
    "Tạo bộ truy vấn có nhãn tài liệu liên quan. Recall@K đo phần tài liệu liên quan tìm được. Precision@K đo tỷ lệ kết quả liên quan trong top K. MRR chú trọng vị trí kết quả đúng đầu tiên. nDCG xét cả mức độ liên quan và vị trí.",
  ],
  [
    "19-07",
    "Khi bằng chứng vượt ngân sách token, bạn chọn và nén ngữ cảnh thế nào?",
    "Xếp hạng lại các ứng viên, bỏ đoạn trùng, giữ các phần bổ sung thông tin cho nhau. Trích xuất câu có bằng chứng kèm nguồn. Dành chỗ cho chỉ dẫn, câu hỏi và đầu ra trước khi lấp phần ngữ cảnh còn lại.",
  ],
  [
    "19-08",
    "Bạn chẩn đoán kết quả RAG lỗi thời, mâu thuẫn hoặc thiếu như thế nào?",
    "Tái hiện bằng truy vấn mẫu. So phiên bản nguồn với chỉ mục và nhật ký nạp dữ liệu. Kiểm tra quyền, chia đoạn, top-k và reranking. Nếu nhiều phiên bản mâu thuẫn, kiểm tra thời điểm hiệu lực và độ tin cậy của nguồn.",
  ],
  [
    "19-09",
    "Khi nào cần RAG thông thường, Agentic RAG hoặc không cần truy xuất?",
    "Viết lại văn bản đã có thường không cần truy xuất. Tra một chính sách cụ thể có thể chỉ cần một lượt RAG. Câu hỏi nhiều bước phải chọn nguồn theo kết quả trước phù hợp với Agentic RAG.",
  ],
  [
    "19-10",
    "Thiết kế planner thế nào khi câu hỏi cần nhiều nguồn tri thức?",
    "Phân rã câu hỏi thành các nhiệm vụ nhỏ, xác định quan hệ phụ thuộc, nguồn và công cụ phù hợp. Chạy song song phần độc lập, kiểm tra mức đủ của bằng chứng rồi mới tổng hợp hoặc điều chỉnh kế hoạch.",
  ],
  [
    "19-11",
    "Bạn triển khai iterative retrieval ra sao khi chưa đủ bằng chứng?",
    "Đánh giá phần còn thiếu sau lần truy xuất đầu. Viết lại truy vấn hoặc đổi nguồn, loại kết quả trùng rồi kiểm tra lại. Dừng khi đủ bằng chứng, không có tiến triển hoặc đã hết số lượt cho phép.",
  ],
  [
    "19-12",
    "Làm sao tạo câu trả lời có trích dẫn đáng tin cậy?",
    "Giữ mã tài liệu, số trang và đoạn văn từ khâu thu thập. Ghép từng nhận định với đoạn hỗ trợ, kiểm tra nội dung trích dẫn có thực sự chứng minh nhận định đó và loại phần không có căn cứ.",
  ],
  [
    "19-13",
    "Agentic RAG nên làm gì nếu không tìm thấy đủ bằng chứng?",
    "Chỉ trả lời phần được tài liệu hỗ trợ. Nêu rõ phần còn thiếu, hỏi thêm nếu truy vấn mơ hồ hoặc chuyển cho người có chuyên môn. Kiểm tra tình huống không có câu trả lời trong bộ đánh giá.",
  ],
  [
    "19-14",
    "Bạn chọn một Agent có nhiều công cụ hay nhiều Agent chuyên biệt?",
    "Xét số bước, độ khác biệt giữa các nhiệm vụ và nhu cầu tách quyền. Thử một Agent trước, đo lỗi chọn công cụ, độ trễ và chi phí. Tách Agent khi chuyên môn hóa đem lại lợi ích đủ lớn để bù chi phí điều phối.",
  ],
  [
    "19-15",
    "Bạn chọn supervisor, router, planner-executor hay peer-to-peer như thế nào?",
    "Router chuyển yêu cầu đến một nơi phù hợp. Supervisor theo dõi và giao việc nhiều lượt. Planner-executor phù hợp khi phải lập kế hoạch có phụ thuộc. Peer-to-peer phù hợp khi các bên tự phối hợp và có giao thức trao đổi rõ ràng.",
  ],
  [
    "19-16",
    "Bước nào nên chạy song song trong một workflow nghiên cứu?",
    "Phân tích câu hỏi và lập kế hoạch theo thứ tự. Tra cứu các nguồn độc lập song song, đợi kết quả cần thiết rồi kiểm chứng và tổng hợp. Đặt thời hạn cho từng nhánh và xác định cách xử lý kết quả thiếu.",
  ],
  [
    "19-17",
    "Bạn quản lý shared state giữa các Agent trong LangGraph như thế nào?",
    "Định nghĩa cấu trúc trạng thái gồm truy vấn, kế hoạch, thông điệp, kết quả và metadata. Mỗi nút chỉ trả về phần cập nhật cần thiết. Định nghĩa quy tắc hợp nhất cho trường có nhiều nhánh cùng ghi.",
  ],
  [
    "19-18",
    "Làm sao thiết kế routing và checkpoint để tiếp tục một workflow bị gián đoạn?",
    "Dùng trạng thái để quyết định nhánh tiếp theo và lưu checkpoint bền vững theo mã phiên. Khi tiếp tục, nạp trạng thái gần nhất và tránh lặp lại tác dụng phụ của công cụ đã chạy.",
  ],
  [
    "19-19",
    "Bạn ngăn việc giao việc và gọi công cụ lặp vô hạn ra sao?",
    "Theo dõi số bước, độ sâu giao việc, công cụ và tham số đã gọi. Đặt giới hạn thời gian, chi phí và số vòng lặp. Nếu trạng thái lặp mà không có bằng chứng mới, dừng và trả lại phần kết quả có căn cứ.",
  ],
  [
    "19-20",
    "Bạn xử lý thế nào khi một Agent thất bại hoặc nhiều Agent cho kết quả xung đột?",
    "Ghi trạng thái thành công, thất bại hoặc hoàn thành một phần cho từng nhiệm vụ. Thử lại có giới hạn với lỗi tạm thời. Đối chiếu kết quả bằng nguồn và tiêu chí xác thực, báo rõ phần chưa giải quyết được.",
  ],
  [
    "04-01",
    "Khi nào nên dùng ReAct thay vì Plan and Execute?",
    "ReAct phù hợp khi kết quả mỗi lần gọi công cụ quyết định bước kế tiếp. Plan and Execute phù hợp hơn nếu có thể xác định các bước và phụ thuộc từ đầu.",
  ],
  [
    "04-01",
    "Reflection giúp cải thiện kết quả của Agent như thế nào?",
    "Agent tạo bản đầu, đánh giá theo tiêu chí, xác định lỗi rồi sửa. Với code, có thể dùng kết quả test làm phản hồi và giới hạn số lượt sửa.",
  ],
  [
    "04-01",
    "Khi nào cần nhiều Agent phối hợp?",
    "Khi nhiệm vụ có các phần tương đối độc lập, đòi hỏi kỹ năng hoặc công cụ khác nhau. Cần cân nhắc chi phí điều phối và số lần gọi mô hình so với một quy trình đơn giản.",
  ],
];
