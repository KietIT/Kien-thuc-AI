// The 16-02 pilot uses one diagram per teaching beat. Coordinates refer to the original scan.
const boxes = {
  0: [0, 0, 825, 997],
  1: [9, 100, 398, 384],
  2: [400, 98, 821, 383],
  3: [12, 388, 232, 717],
  31: [229, 422, 457, 718],
  4: [465, 388, 815, 574],
  41: [465, 570, 815, 730],
  5: [18, 720, 804, 897],
  51: [142, 751, 270, 893],
  52: [272, 751, 399, 893],
  53: [401, 751, 538, 893],
  54: [535, 751, 668, 893],
  55: [667, 751, 807, 893],
  6: [15, 896, 420, 997],
};
const ink = "#102d32",
  white = "#f5fcfb",
  mint = "#74f2cc",
  gold = "#ffcc81",
  sub = "#b1d2d0",
  red = "#ff9f91";
export function classroom(st, lesson, img, s, block, fit) {
  const { ctx: c, W, H, isPortrait: v } = st;
  const [type, ...data] = s.scene,
    mode = +data[0];
  const x = v ? 80 : 92,
    w = v ? 920 : 746,
    bx = v ? 80 : 914,
    by = v ? 425 : 164;
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0b262e");
  bg.addColorStop(1, "#06181d");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  for (let i = bx; i < bx + 930; i += 32)
    for (let j = by; j < by + 752; j += 32) {
      c.fillStyle = "#ffffff12";
      c.fillRect(i, j, 2.5, 2.5);
    }
  const put = (
    str,
    x,
    y,
    size,
    maxWidth,
    color = white,
    weight = 700,
    align = "left",
  ) =>
    st.drawText(str, x, y, {
      size,
      color,
      weight,
      align,
      maxWidth,
      family: "Arial",
    });
  const txt = (str, u, z, size, width, col, weight = 700) =>
    put(str, bx + u, by + z, size, width, col, weight, "center");
  const rect = (u, z, a, b, col, r = 22) => {
    c.beginPath();
    c.roundRect(bx + u, by + z, a, b, r);
    c.fillStyle = col;
    c.fill();
  };
  const line = (u, z, u2, z2, color, width = 3) => {
    c.beginPath();
    c.moveTo(bx + u, by + z);
    c.lineTo(bx + u2, by + z2);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const circle = (u, z, r, col, border) => {
    c.beginPath();
    c.arc(bx + u, by + z, r, 0, 2 * Math.PI);
    c.fillStyle = col;
    c.fill();
    if (border) {
      c.lineWidth = 4;
      c.strokeStyle = border;
      c.stroke();
    }
  };
  put("AI ATLAS     /     " + (lesson.subject || "NỀN TẢNG AI"), x, v ? 160 : 111, 32, w, mint);
  put(s.chapter, x, v ? 228 : 207, 39, w, sub, 500);
  block(
    st,
    s.board[s.step],
    x,
    v ? 246 : 238,
    w,
    v ? 158 : 216,
    v ? 56 : 55,
    700,
    white,
  );
  const task = s.thinking
    ? "Dừng lại và thử trả lời"
    : type === "page"
      ? "Trên trang gốc"
      : type === "formula"
        ? "Cùng tính"
        : type === "matrix"
          ? "Bảng sai số"
          : s.text.endsWith("?")
            ? "Em thử nghĩ xem"
            : "Giảng giải";
  put(task, x, v ? 1274 : 539, 35, w, gold);
  block(st, s.phrase, x, v ? 1305 : 568, w, v ? 368 : 345, 51, 500, white);
  c.fillStyle = "#39525a";
  c.fillRect(x, v ? 1750 : 987, w, 7);
  c.fillStyle = mint;
  c.fillRect(x, v ? 1750 : 987, (w * (s.i + 1)) / lesson.cues.length, 7);
  switch (type) {
    case "page": {
      const inset = mode >= 51 && mode <= 55;
      if (inset) {
        fit(c, img, boxes[5], bx, by + 8, 920, 216);
        const index = mode - 51;
        line(22 + index * 153, 237, 136 + index * 153, 237, gold, 8);
      }
      fit(
        c,
        img,
        boxes[mode],
        bx,
        by + (inset ? 275 : 0),
        920,
        inset ? 450 : 752,
      );
      break;
    }
    case "mail": {
      rect(8, 100, 904, 544, "#f7faf2");
      rect(8, 100, 904, 115, "#d2f4ea");
      circle(81, 158, 34, ink);
      line(61, 147, 81, 163, mint);
      line(81, 163, 101, 147, mint);
      put(data[0], bx + 145, by + 173, 42, 730, ink);
      block(st, data[1], bx + 52, by + 239, 800, 135, 54, 700, ink);
      block(st, data[2], bx + 52, by + 390, 800, 140, 43, 500, ink);
      line(52, 542, 870, 542, "#bedad3", 2);
      txt(data[3], 458, 610, 38, 830, "#963916");
      break;
    }
    case "list": {
      txt(data[0], 460, 118, 53, 898, mint);
      data.slice(1).forEach((str, i) => {
        const active = i === s.focus,
          z = 177 + i * 171;
        rect(5, z, 910, 147, active ? "#dff9ef" : "#16363e");
        circle(76, z + 74, 30, active ? ink : "#224a52");
        txt(String(i + 1), 76, z + 86, 33, 48, mint);
        block(
          st,
          str,
          bx + 137,
          by + z + 7,
          742,
          132,
          44,
          600,
          active ? ink : white,
        );
      });
      break;
    }
    case "formula": {
      const exercise = {
        "Có “miễn phí”": ["3 / ?", "3 thư rác và 1 thư tốt có cụm từ này"],
        "Quy tắc ra quyết định": [
          "Điểm ≥ 50% → chặn",
          "Hai nhóm 4 thư · 75% và 25% thư rác",
        ],
        "Thư quảng cáo · x = 1, y = 0": [
          "2x − 3y − 1 = ?",
          "Điểm âm → cho qua",
        ],
        "Trong nhóm máy đánh dấu": [
          "9 / ?",
          "9 cảnh báo đúng, 6 cảnh báo nhầm",
        ],
        "Một đối thủ rất đơn giản": [
          "1.000 thư, 20 thư rác",
          "Cho tất cả thư đi qua",
        ],
      }[data[0]];
      if (exercise && s.unsolved) data.splice(1, 2, ...exercise);
      txt(data[0], 460, 192, 48, 910, mint);
      rect(6, 261, 908, 180, "#19404a");
      txt(data[1], 460, 375, 68, 864, white);
      txt(data[2], 460, 545, 42, 902, gold);
      break;
    }
    case "rings": {
      const labels = ["AI", "Machine Learning", "Deep Learning"];
      [338, 242, 140].forEach((r, i) => {
        circle(
          460,
          700 - r,
          r,
          ["#184663", "#205b54", "#573f42"][i],
          mode === i ? gold : "#64979b",
        );
        txt(
          labels[i],
          460,
          [124, 315, 570][i],
          i === 2 ? 39 : 47,
          [290, 390, 264][i],
          mode === i ? gold : white,
        );
      });
      break;
    }
    case "net": {
      const levels = [3, 5, 4, 1];
      const at = (i, j) => [
        100 + 240 * i,
        373 + (j - (levels[i] - 1) / 2) * 113,
      ];
      txt(
        [
          "Tín hiệu đầu vào",
          "Kết hợp có trọng số",
          "Học biểu diễn",
          "Điểm đầu ra",
        ][mode],
        460,
        66,
        52,
        910,
        mint,
      );
      for (let i = 0; i < 3; i++)
        for (let a = 0; a < levels[i]; a++)
          for (let b = 0; b < levels[i + 1]; b++) {
            const hot = i === mode - 1 && b === Math.floor(levels[i + 1] / 2);
            line(
              ...at(i, a),
              ...at(i + 1, b),
              hot ? gold : "#34535c",
              hot ? 6 : 3,
            );
          }
      levels.forEach((n, i) => {
        for (let j = 0; j < n; j++)
          circle(
            ...at(i, j),
            28,
            i === mode ? gold : ink,
            i === mode ? white : mint,
          );
        txt(
          ["Đầu vào", "Tầng ẩn 1", "Tầng ẩn 2", "Đầu ra"][i],
          100 + i * 240,
          710,
          35,
          196,
          i === mode ? gold : sub,
        );
      });
      break;
    }
    case "bars": {
      const cut = [0, 0.5, 0.8, 0][mode];
      txt(
        ["Điểm nghi ngờ", "Ngưỡng 0,5", "Ngưỡng 0,8", "Cặp bị xếp ngược"][mode],
        460,
        86,
        54,
        888,
        mint,
      );
      [0.9, 0.7, 0.6, 0.2].forEach((score, i) => {
        const z = 190 + 123 * i,
          col = [red, mint, red, mint][i];
        if (mode === 3 && (i === 1 || i === 2))
          rect(0, z - 27, 915, 112, "#4c452f");
        put(
          ["Rác", "Thư khoa", "Rác", "Thư tốt"][i],
          bx + 12,
          by + z + 43,
          37,
          185,
          white,
        );
        rect(220, z, 585, 58, "#29464c", 9);
        rect(220, z, 585 * score, 58, col, 9);
        txt(score.toFixed(1).replace(".", ","), 860, z + 42, 38, 99, col);
      });
      if (cut) line(220 + cut * 585, 144, 220 + cut * 585, 672, gold, 7);
      txt(
        cut ? "Chạm vạch hoặc vượt vạch → chặn" : "Điểm tăng từ 0 đến 1",
        460,
        734,
        38,
        888,
        gold,
      );
      break;
    }
    case "table":
    case "matrix": {
      const m = type === "matrix";
      const values = m
        ? [
            "Nhãn thật",
            "Chặn",
            "Cho qua",
            "Rác (20)",
            "17",
            "3",
            "Tốt (980)",
            "3",
            "977",
          ]
        : data;
      const left = [0, 390, 660],
        width = [376, 256, 256];
      if (m) txt("1.000 thư  ·  Tháng 5", 460, 93, 50, 890, mint);
      values.forEach((word, i) => {
        const row = Math.floor(i / 3),
          col = i % 3,
          cell = [4, 5, 7, 8].indexOf(i) + 1;
        const hot =
          m &&
          cell > 0 &&
          (mode === cell ||
            (mode === 5 && row === 1) ||
            (mode === 6 && col === 1));
        const z = (m ? 148 : 156) + row * 151;
        rect(
          left[col],
          z,
          width[col],
          137,
          hot ? gold : row === 0 ? "#2b535a" : "#15343d",
          14,
        );
        const label = m && cell > mode ? "?" : word;
        txt(
          label,
          left[col] + width[col] / 2,
          z + 86,
          row && col ? 55 : 39,
          width[col] - 28,
          hot ? ink : row && !col ? mint : white,
        );
      });
      if (m)
        txt(
          [
            "Hàng → thực tế     Cột → quyết định",
            "Bắt đúng · TP",
            "Bỏ sót · FN",
            "Chặn nhầm · FP",
            "Cho qua đúng · TN",
            "Recall = 17 / (17 + 3)",
            "Precision = 17 / (17 + 3)",
          ][mode],
          460,
          696,
          44,
          910,
          gold,
        );
      break;
    }
    default:
      throw Error(type);
  }
}
