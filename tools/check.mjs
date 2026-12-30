import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
const folder = ".ocr/screens";
mkdirSync(folder, { recursive: true });
const executablePath =
  process.env.CHROME_PATH ||
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].find(existsSync);
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--disable-gpu"],
});
const origin = process.env.URL || "http://127.0.0.1:5173/";
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(origin, { waitUntil: "networkidle", timeout: 20000 });
  await page.locator(".topic").first().waitFor();
  const snap = async (name, w, h = 930) => {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: folder + "/" + name + ".png" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    );
  };
  await snap("desk", 1440);
  await snap("mobile", 390, 844);
  await snap("laptop", 1280, 860);
  await page.getByTitle("Dạng danh sách").click();
  assert.equal(await page.locator(".rows .topic").count(), 6);
  await page.locator(".topic").first().click();
  await page.locator(".books a").first().click();
  await page.locator(".sheet img").waitFor();
  await snap("read", 1366);
  await page.getByTitle("Lưu trang").click();
  await page.getByText("Đánh dấu đã ôn").click();
  await page.locator("textarea").fill("Test RAG");
  await page.reload();
  await page.locator("textarea").waitFor();
  assert.equal(await page.locator("textarea").inputValue(), "Test RAG");
  await page.getByText("Văn bản", { exact: true }).click();
  await page.locator(".transcript").waitFor();
  await snap("text", 390);
  await page.getByText("Mục lục").click();
  await page.locator("dialog .contents a").nth(3).click();
  await page.waitForURL("**/#read/16-03");
  await page
    .locator(".reader h1")
    .filter({ hasText: "Giải quyết vấn đề" })
    .waitFor();
  await page.keyboard.press("Control+k");
  await page.locator("input").fill("xac suat co dieu kien");
  await page.locator(".result").first().click();
  await page.waitForURL("**/#read/07-07");
  await page.locator(".toolbar").waitFor();
  await page.getByTitle("Phóng to ảnh", { exact: true }).click();
  await page.locator(".zoom").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".menu").click();
  await page.getByText("Đã lưu", { exact: true }).first().click();
  await page.getByText("Test RAG").waitFor();
  await page.locator(".menu").click();
  await page.getByText("Phỏng vấn", { exact: true }).first().click();
  await page.getByText("SQL", { exact: true }).first().click();
  await page.getByText("Xem gợi ý trả lời").click();
  await page.locator("pre").waitFor();
  await snap("sql", 390);
  await page.getByTitle("Câu tiếp theo").click();
  assert.equal(await page.locator("pre").count(), 0);
  await page.locator(".books a").first().click();
  await page.getByText("Từng câu", { exact: true }).click();
  await page.locator(".focus image").waitFor({ state: "attached" });
  await page.getByTitle("Phần sau").click();
  await page.getByText("Phần 2 / 14 trên trang").waitFor();
  await snap("focus", 375);
  await page.goto(origin + "#read/01-09");
  await page.getByText("Phần 1 / 15 trên trang").waitFor();
  await snap("rag", 1250);
  await page.getByText("Video", { exact: true }).click();
  await page.locator(".cues button").first().waitFor();
  assert((await page.locator(".cues button").count()) > 30);
  await page.waitForFunction(
    () => document.querySelector("video")?.duration > 5,
  );
  await page.locator(".lessonTools select").selectOption("1.5");
  await page.locator(".cues button").nth(2).click();
  await page.waitForFunction(
    () =>
      document.querySelector("video").currentTime > 2 &&
      !document.querySelector("video").paused,
  );
  await page.locator("video").evaluate((v) => v.pause());
  await page.locator("video").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForURL("**/#read/01-09");
  await snap("lesson-small", 375);
  await page.getByText("Ảnh gốc", { exact: true }).click();
  await page.getByText("Video", { exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector("video")?.currentTime > 1,
  );
  assert.equal(
    await page.locator("video").evaluate((v) => v.playbackRate),
    1.5,
  );
  await page.locator(".lessonTools button").last().click();
  await page.waitForFunction(
    () =>
      document.querySelector("video").duration -
        document.querySelector("video").currentTime <
      12,
  );
  await page.goto(origin + "#video/16-02");
  await page.locator('video[src="/pilot/16-02.mp4"]').waitFor();
  await page.waitForFunction(
    () => document.querySelector("video")?.duration > 2063,
  );
  await page.locator(".lessonTools button").first().click();
  await page.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.2,
  );
  await snap("lesson", 1400);
  const chapters = page.getByLabel("Chọn chương bài giảng");
  await chapters.locator("option").nth(12).waitFor({ state: "attached" });
  assert.equal(await chapters.locator("option").count(), 13);
  await chapters.selectOption({ index: 1 });
  await page.locator(".boardSteps button").nth(2).click();
  await page
    .locator('.boardSteps li:nth-child(3) [aria-current="step"]')
    .waitFor();
  await snap("lesson-chapters", 375);
  await snap("lesson-board", 1400);
  await chapters.selectOption({ index: 10 });
  await page.waitForFunction(
    () => document.querySelector("video").currentTime > 1570,
  );
  await page.locator(".lessonTools button").last().click();
  await page.waitForFunction(
    () => document.querySelector("video").currentTime > 2015,
  );
  await page.locator("video").evaluate((v) => v.pause());
  await page.getByRole("button", { name: /Ôn nhanh ·/ }).click();
  await page.locator('video[src="/lessons/16-02.mp4"]').waitFor();
  await page.waitForFunction(
    () => document.querySelector("video").duration < 290,
  );
  await page.getByRole("button", { name: /Học chi tiết ·/ }).click();
  await page.waitForFunction(
    () => document.querySelector("video").currentTime > 2015,
  );
  await page.getByTitle("Trang sau").click();
  await page.locator('video[src="/pilot/16-03.mp4"]').waitFor();
  assert.equal(await page.locator("video").evaluate((v) => v.paused), true);
  for (const id of ["16-03", "03-06", "12-01", "23-14"]) {
    await page.goto(origin + "#video/" + id);
    await page.locator('video[src="/pilot/' + id + '.mp4"]').waitFor();
    await chapters.locator("option").nth(3).waitFor({ state: "attached" });
    const chapterIndex = await chapters
      .locator("option")
      .evaluateAll((options) => options.length - 2);
    assert(chapterIndex > 1);
    await chapters.selectOption({ index: chapterIndex });
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return !v.seeking && v.currentTime > 60 && v.readyState >= 2 && !v.paused;
    });
    await page.locator("video").evaluate((v) => v.pause());
    await page.getByRole("button", { name: /Ôn nhanh ·/ }).click();
    await page.locator('video[src="/lessons/' + id + '.mp4"]').waitFor();
    await page.waitForFunction(
      () => document.querySelector("video").duration > 1,
    );
    assert.equal(await page.locator("video").evaluate((v) => v.currentTime), 0);
    await page.getByRole("button", { name: /Học chi tiết ·/ }).click();
    await page.waitForFunction(
      () => document.querySelector("video").currentTime > 60,
    );
  }
  await page.goto(origin + "#path");
  await page.locator(".step").first().waitFor();
  assert.equal(await page.locator(".step .books a").count(), 24);
  assert.equal(await page.locator("progress").getAttribute("value"), "1");
  await page.getByTitle("Giao diện tối").click();
  await page.locator(".brand").click();
  await page.getByTitle("Dạng lưới").click();
  await snap("night", 1210);
  assert.deepEqual(errors, []);
  console.log(
    "Navigation, persistence, notes, search, interview, responsive and theme checks passed.",
  );
} finally {
  await browser.close();
}
