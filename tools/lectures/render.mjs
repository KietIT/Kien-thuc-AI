import { startStaticServer } from "../../.ocr/explainer-video/core/render/server.mjs";
import { launchHeadlessBrowser } from "../../.ocr/explainer-video/core/render/browser.mjs";
import { titles } from "../../src/library.ts";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const cache = process.env.LECTURE_CACHE || ".ocr/lectures";
const pages = JSON.parse(fs.readFileSync("public/library.json"));
const units = process.env.ATLAS_UNITS;
const list = units
  ? JSON.parse(fs.readFileSync(units)).map(({ id, source }) => ({
      ...pages.find((p) => p.id === source),
      id,
      source,
    }))
  : pages;
const server = await startStaticServer({
  extraMount: path.resolve("tools/lectures"),
});
const browser = await launchHeadlessBrowser();
const jobs = process.argv.slice(2);
const start = Date.now();
try {
  const views = await Promise.all(
    ["16:9", "9:16"].map(async (a) => {
      const tab = await browser.newPage();
      await tab.goto(
        server.baseUrl + "/external/index.html?capture=1&batch=1&aspect=" + a,
      );
      await tab.waitForFunction(() => typeof window.prepare === "function");
      return tab;
    }),
  );
  let count = 0;
  for (const p of list) {
    const id = p.id,
      dir = cache + "/" + id;
    if (jobs.length && !jobs.includes(id)) continue;
    if (!fs.existsSync(dir + ".json")) continue;
    if (
      !jobs.length &&
      fs.existsSync(dir + "/shots.json") &&
      fs.statSync(dir + "/shots.json").mtimeMs >=
        fs.statSync(dir + ".json").mtimeMs
    )
      continue;
    const lesson = {
      ...JSON.parse(fs.readFileSync(dir + ".json")),
      regions: p.regions,
      book: titles[p.book],
      cover: p.title === "Trang bìa",
    };
    if (lesson.cover) lesson.title = titles[p.book];
    const url =
      "data:image/png;base64," +
      fs.readFileSync("public/pages/" + (p.source || id) + ".png", "base64");
    const extras = Object.fromEntries(
      [...new Set(lesson.cues.map((c) => c.illustration).filter(Boolean))].map(
        (k) => [
          k,
          "data:image/png;base64," +
            fs.readFileSync("public/pages/" + k + ".png", "base64"),
        ],
      ),
    );
    const [times] = await Promise.all(
      views.map((tab) =>
        tab.evaluate((arg) => window.prepare(arg), { url, lesson, extras }),
      ),
    );
    fs.mkdirSync(dir, { recursive: true });
    for (const [j, tab] of views.entries()) {
      const issues = await tab.evaluate((ts) => {
        const errors = [];
        for (const t of ts) {
          const { width, height, texts } = window.__EXPLAINER_READCHECK__(
            t + 0.001,
          );
          if (!texts.length) errors.push(t);
          for (const [i, a] of texts.entries()) {
            if (
              a.x0 < 14 ||
              a.y0 < 14 ||
              a.x1 > width - 14 ||
              a.y1 > height - 14
            )
              errors.push(a.text);
            for (const b of texts.slice(0, i)) {
              const x = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
              const y = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
              if (
                x > 0 &&
                y > 0 &&
                x * y >
                  0.32 *
                    Math.min(
                      (a.x1 - a.x0) * (a.y1 - a.y0),
                      (b.x1 - b.x0) * (b.y1 - b.y0),
                    )
              )
                errors.push(a.text + "/" + b.text);
            }
          }
        }
        return errors;
      }, times);
      assert.equal(issues.length, 0, id + " " + j + ": " + issues.join(", "));
    }
    for (const [i, t] of times.entries()) {
      const data = await views[0].evaluate((t) => {
        window.seekTo(t + 0.001);
        return window.STAGE.canvas.toDataURL("image/jpeg", 0.91).split(",")[1];
      }, t);
      fs.writeFileSync(dir + "/" + i + ".jpg", Buffer.from(data, "base64"));
    }
    fs.writeFileSync(dir + "/shots.json", JSON.stringify(times));
    if (++count % 10 === 1)
      console.log(id, times.length, Math.round((Date.now() - start) / 1000));
  }
  console.log("Rendered", count);
} finally {
  await browser.close();
  await server.close();
}
