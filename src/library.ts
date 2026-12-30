export const topics = [
  {
    name: "AI & Machine Learning",
    desc: "Nền tảng AI, học máy và các thuật toán cốt lõi.",
    books: [16, 17, 20],
  },
  {
    name: "Generative AI",
    desc: "Mô hình tạo sinh, LLM và kỹ thuật viết prompt.",
    books: [10, 11, 18],
  },
  {
    name: "RAG & AI Agent",
    desc: "Truy xuất tri thức, vector database và kiến trúc Agent.",
    books: [15, 4],
  },
  {
    name: "Toán cho AI",
    desc: "Đại số tuyến tính, giải tích, xác suất và thống kê.",
    books: [6, 21, 5, 7],
  },
  {
    name: "Lập trình & DSA",
    desc: "Python, lập trình hướng đối tượng và giải thuật.",
    books: [22, 23, 13, 14, 8],
  },
  {
    name: "Công cụ phát triển",
    desc: "Quản lý mã nguồn với Git và triển khai với Docker.",
    books: [12, 9],
  },
];
export const interviews = [0, 1, 19, 2, 3];
export const titles = [
  "Generative AI",
  "Retrieval-Augmented Generation",
  "System Design",
  "SQL thực chiến",
  "4 kiến trúc AI Agent",
  "Giải tích",
  "Toán cho Machine Learning",
  "Xác suất & thống kê",
  "Cấu trúc dữ liệu và giải thuật",
  "Docker",
  "Cẩm nang GenAI",
  "Generative AI từ cơ bản đến nâng cao",
  "Lệnh Git & GitHub",
  "Lập trình hướng đối tượng",
  "Cẩm nang OOP",
  "Cẩm nang RAG",
  "Cẩm nang Trí tuệ nhân tạo",
  "Ghi chú Artificial Intelligence",
  "Lộ trình GenAI Engineer",
  "RAG và Agentic AI",
  "7 thuật toán Machine Learning",
  "Toán cho ML qua hình vẽ",
  "Tổng hợp kiến thức Python",
  "Python từ cơ bản đến nâng cao",
];
export const path = [
  [
    "Nền tảng toán học",
    "Giải thích gradient, xác suất có điều kiện và cách biểu diễn dữ liệu bằng vector.",
    6,
    21,
    5,
    7,
  ],
  [
    "Lập trình và giải thuật",
    "Viết lại một thuật toán bằng Python và phân tích chi phí thời gian, bộ nhớ.",
    22,
    23,
    8,
    13,
    14,
  ],
  [
    "Trí tuệ nhân tạo và học máy",
    "So sánh các mô hình và giải thích vì sao bạn chọn một mô hình cho bài toán khóa luận.",
    16,
    17,
    20,
  ],
  [
    "Mô hình tạo sinh và truy xuất",
    "Vẽ luồng dữ liệu từ tài liệu đến câu trả lời và xác định bước có thể gây lỗi.",
    10,
    11,
    18,
    15,
    4,
  ],
  [
    "Công cụ và triển khai",
    "Mô tả cách quản lý phiên bản và đóng gói ứng dụng để người khác chạy lại.",
    12,
    9,
  ],
  [
    "Luyện phỏng vấn",
    "Trả lời thành tiếng, giải thích một đánh đổi và liên hệ với dự án bạn đã làm.",
    ...interviews,
  ],
] as [string, string, ...number[]][];
export type Page = {
  id: string;
  book: number;
  number: number;
  title: string;
  text: string;
  regions: number[][];
  edited: boolean;
};
export const key = (book: number, n: number) =>
  [book, n].map((i) => String(i).padStart(2, "0")).join("-");
export const fold = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
export const topicOf = (b: number) =>
  topics.findIndex((t) => t.books.includes(b));
const normalized = new WeakMap<Page, string>();
function searchableText(page: Page) {
  const cached = normalized.get(page);
  if (cached !== undefined) return cached;
  const text = fold(page.text);
  normalized.set(page, text);
  return text;
}
export function findPages(data: Page[], value: string) {
  const q = fold(value);
  if (!q) return [];
  return data
    .map((p) => {
      const title = fold(p.title),
        book = fold(titles[p.book]),
        text = searchableText(p);
      const rank =
        title === q
          ? 5
          : title.includes(q)
            ? 4
            : book.includes(q)
              ? 3
              : text.includes(q)
                ? 2
                : q
                      .split(" ")
                      .every((w) =>
                        [title, book, text].some((s) => s.includes(w)),
                      )
                  ? 1
                  : 0;
      return { p, rank };
    })
    .filter((r) => r.rank)
    .sort((a, b) => b.rank - a.rank)
    .map((r) => r.p);
}
