import { classroom } from "./classroom.mjs";
// A chalkboard beside the source sheet. Each change of focus is timed to the recorded voice.
export function frames(lesson) {
  const out = [];
  lesson.cues.forEach((cue, i) => {
    const words = cue.text.split(" ");
    const lead = cue.lead || 0;
    if (lead)
      out.push({
        ...cue,
        i,
        phrase: "Đọc câu hỏi trên ảnh và thử trả lời trước khi nghe lời giải.",
        thinking: true,
      });
    let count = Math.max(
      1,
      Math.ceil(
        (cue.end - cue.start - (cue.pause || 0) - lead) /
          (lesson.pilot || lesson.studio ? 4.8 : 5.9),
      ),
      Math.ceil(words.length / 23),
    );
    let a = 0;
    for (let part = 0; part < count; part++) {
      let b =
        part === count - 1
          ? words.length
          : Math.round(a + (words.length - a) / (count - part));
      if (b !== words.length) {
        const stop = words.findIndex(
          (w, j) => j >= b - 4 && j < b + 3 && /[,.?]$/.test(w),
        );
        if (stop >= a + 4 && stop < words.length - 4) b = stop + 1;
      }
      out.push({
        ...cue,
        i,
        start:
          cue.start +
          lead +
          ((cue.end - cue.start - (cue.pause || 0) - lead) * a) / words.length,
        phrase: words.slice(a, b).join(" "),
      });
      if ((lesson.pilot || lesson.studio) && cue.pause && part === count - 1)
        out.push({ ...out.at(-1), start: cue.end - cue.pause, thinking: true });
      a = b;
    }
  });
  if (lesson.pilot || lesson.studio) {
    for (let i = 0, j; i < out.length; i = j) {
      j = i + 1;
      while (j < out.length && String(out[j].scene) === String(out[i].scene))
        j++;
      const pause = out.slice(i, j).findIndex((frame) => frame.thinking);
      for (let k = i; k < j; k++) {
        out[k].unsolved = k - i <= pause;
        out[k].focus = Math.min(2, Math.floor(((k - i) * 3) / (j - i)));
      }
    }
  }
  return out;
}
function textBlock(st, str, x, y, w, h, size, weight, color) {
  const ctx = st.ctx;
  let lines;
  do {
    ctx.font = weight + " " + size + "px Arial";
    lines = [""];
    for (const word of str.split(" ")) {
      const next = (lines.at(-1) + " " + word).trim();
      if (ctx.measureText(next).width > w && lines.at(-1)) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    if (lines.length * size * 1.28 <= h) break;
    size -= 2;
  } while (size >= 26);
  const top = y + (h - lines.length * size * 1.28) / 2;
  lines.forEach((line, i) =>
    st.drawText(line, x, top + size * (i * 1.28 + 1), {
      size,
      weight,
      color,
      maxWidth: w,
      family: "Arial",
    }),
  );
}
const ai = [
  [0, 0, 825, 997],
  [0, 96, 408, 388],
  [403, 96, 825, 388],
  [403, 96, 825, 388],
  [5, 383, 463, 722],
  [5, 383, 463, 722],
  [5, 383, 463, 722],
  [465, 382, 825, 735],
  [465, 382, 825, 735],
  [0, 716, 825, 997],
  [0, 716, 825, 997],
];
function fit(ctx, img, box, x, y, w, h) {
  const [l, t, r, b] = box;
  const s = Math.min(w / (r - l), h / (b - t));
  const a = (r - l) * s,
    d = (b - t) * s;
  x += (w - a) / 2;
  y += (h - d) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, a, d, 14);
  ctx.clip();
  ctx.drawImage(img, l, t, r - l, b - t, x, y, a, d);
  ctx.restore();
}
export function draw(st, lesson, img, shots, t) {
  const { ctx: c, W, H, isPortrait: v } = st;
  const seg = shots.findLast((s) => s.start <= t) || shots[0];
  if (lesson.pilot || seg.scene)
    return classroom(st, lesson, img, seg, textBlock, fit);
  if (seg.illustration) img = lesson.images[seg.illustration];
  const tip = seg.region === -1;
  const full = [0, 0, img.width, img.height];
  const region = seg.illustration
    ? full
    : lesson.regions[seg.region] ||
      (lesson.id === "16-02" && ai[seg.original ?? seg.i]);
  const a = tip ? "#ffcd89" : "#6df1c1";
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, tip ? "#352c24" : "#112c33");
  g.addColorStop(1, "#081819");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#ffffff0b";
  for (let x = 16; x < W; x += 40)
    for (let y = 16; y < H; y += 40) c.fillRect(x, y, 2, 2);
  const x = v ? 74 : 100,
    w = v ? 932 : 844;
  const line = (s, y, size, col, wide = w) =>
    st.drawText(s, x, y, {
      size,
      weight: 600,
      color: col,
      family: "Arial",
      maxWidth: wide,
    });
  line(
    "AI Atlas    /    " + (lesson.subject || lesson.book),
    v ? 164 : 112,
    35,
    a,
  );
  textBlock(
    st,
    seg.board || seg.illustration ? seg.chapter : lesson.title,
    x,
    v ? 195 : 165,
    w,
    v ? 160 : 225,
    64,
    700,
    "#ffffff",
  );
  const tag = seg.thinking
    ? "Tự trả lời"
    : tip
      ? "Mẹo nhớ"
      : seg.board
        ? "Bước " + (seg.step + 1) + " / " + seg.board.length
        : seg.illustration
          ? "Liên hệ"
          : seg.region != null
            ? "Phần " + (seg.region + 1) + " / " + lesson.regions.length
            : lesson.cover
              ? "Tổng quan"
              : seg.i === 0
                ? "Bắt đầu"
                : "Giải thích";
  line(tag, v ? 1326 : 498, 36, a);
  c.fillStyle = a;
  c.fillRect(x, v ? 1356 : 529, 94, 6);
  textBlock(
    st,
    seg.phrase,
    x,
    v ? 1380 : 565,
    w,
    v ? 306 : 350,
    v ? 54 : 56,
    500,
    "#f4faf7",
  );
  const rect = v ? [66, 380, 948, 870] : [990, 64, 852, 942];
  let box = region || full;
  if (!tip && !region && !lesson.cover && seg.i > 0 && lesson.cues.length > 3) {
    const viewHeight = Math.min(img.height, Math.round(img.width * 1.04));
    const top = Math.round(
      (img.height - viewHeight) *
        Math.max(
          0,
          Math.min(
            1,
            ((seg.original ?? seg.i) - 1) /
              Math.max(1, (lesson.baseCount ?? lesson.cues.length) - 3),
          ),
        ),
    );
    box = [0, top, img.width, top + viewHeight];
  }
  if (seg.board) {
    let [bx, by, bw, bh] = rect;
    if (seg.diagram) {
      const height = Math.round(bh * 0.46);
      fit(c, img, seg.diagram, bx, by, bw, height);
      by += height + 24;
      bh -= height + 24;
    }
    const gap = 16,
      n = seg.board.length;
    const h = Math.min(228, (bh + gap) / n - gap);
    const y0 = by + (bh - (h + gap) * n + gap) / 2;
    seg.board.forEach((label, i) => {
      const y = y0 + i * (h + gap);
      const active = i === seg.step;
      c.fillStyle = active ? "#ddfff1" : i < seg.step ? "#214345" : "#163235";
      c.beginPath();
      c.roundRect(bx, y, bw, h, 23);
      c.fill();
      const col = active ? "#0b3432" : i < seg.step ? "#d9eeea" : "#98b9b4";
      textBlock(
        st,
        String(i + 1).padStart(2, "0"),
        bx + 28,
        y,
        76,
        h,
        36,
        700,
        active ? "#007653" : "#6df1c1",
      );
      const reveal = !lesson.studio || i <= seg.step;
      textBlock(
        st,
        reveal ? label : "·  ·  ·",
        bx + 112,
        y + 6,
        bw - 144,
        h - 12,
        46,
        600,
        col,
      );
    });
  } else fit(c, img, box, ...rect);
  const y = v ? 1762 : 989;
  const len = lesson.cues.length;
  for (let i = 0; i < len; i++) {
    c.fillStyle = i <= seg.i ? a : "#ffffff40";
    c.fillRect(x + (i * w) / len, y, w / len - Math.min(6, w / len / 4), 8);
  }
}
