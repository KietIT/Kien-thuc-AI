import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  createReadStream,
  existsSync,
  fstatSync,
  lstatSync,
  openSync,
  readSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = "KietIT/Kien-thuc-AI";
const ref = "refs/heads/main";
const branch = "media-index";
const file = "videos.json";
const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  }).trim();
const gitPath = (path) => git("rev-parse", "--git-path", path);
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const log = (...args) => console.error("[AI Atlas]", ...args);

function api(path, { body, method = "POST", mp4 } = {}) {
  const endpoint = "repos/" + repo + "/" + path;
  const args = [
    "api",
    "--hostname",
    "github.com",
    mp4 ? "https://uploads.github.com/" + endpoint : endpoint,
  ];
  if (body) args.push("--method", method, "--input", "-");
  if (mp4)
    args.push(
      "--method",
      "POST",
      "-H",
      "Content-Type: video/mp4",
      "--input",
      mp4,
    );
  const data = execFileSync("gh", args, {
    input: body ? JSON.stringify(body) : undefined,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: mp4 ? 900000 : 45000,
    stdio: ["pipe", "pipe", "inherit"],
  });
  return JSON.parse(data);
}

export function matchesPush(remote, url, currentBranch, updates) {
  const urls = [
    "https://github.com/",
    "git@github.com:",
    "ssh://git@github.com/",
  ];
  if (
    currentBranch !== "main" ||
    remote !== "origin" ||
    !urls.some(
      (prefix) =>
        url.replace(/\.git$/, "").toLowerCase() ===
        (prefix + repo).toLowerCase(),
    )
  )
    return false;
  // Git supplies no ref lines for an up-to-date push (including video-only pushes).
  return (
    !updates.trim() ||
    updates
      .trim()
      .split(/\r?\n/)
      .some((line) => {
        const [local, , dest] = line.split(" ");
        return dest === ref && (local === ref || local === "HEAD");
      })
  );
}

function install() {
  const hook = gitPath("hooks/pre-push");
  const script = '#!/bin/sh\nexec node tools/media.mjs push "$@"\n';
  if (existsSync(hook)) {
    if (readFileSync(hook, "utf8") !== script)
      throw Error("Đã có pre-push khác. Hãy ghép hook thủ công.");
  } else {
    writeFileSync(hook, script, { mode: 0o755, flag: "wx" });
  }
  log("Đã bật đồng bộ cho git push origin main.");
}

export const stamp = (path) => {
  const f = lstatSync(path, { bigint: true });
  if (!f.isFile() || f.size === 0n || f.size >= 2147483648n)
    throw Error("MP4 không hợp lệ hoặc vượt giới hạn: " + path);
  return [f.ino, f.size, f.mtimeNs, f.ctimeNs].join(":");
};

export async function digest(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path, {
    highWaterMark: 1024 * 1024,
  }))
    hash.update(chunk);
  return hash.digest("hex");
}

// Read movie duration from mvhd. Reject incomplete top-level boxes before publishing.
export function seconds(path) {
  const fd = openSync(path, "r");
  function read(offset, size) {
    const buffer = Buffer.alloc(size);
    if (readSync(fd, buffer, 0, size, offset) !== size)
      throw Error("MP4 chưa hoàn chỉnh: " + path);
    return buffer;
  }
  let duration = 0,
    media = false;
  function boxes(start, end, inMovie) {
    for (let pos = start; pos < end;) {
      const header = read(pos, 8);
      const size = header.readUInt32BE(0) || end - pos;
      const type = header.toString("ascii", 4, 8);
      const next =
        pos + (size === 1 ? Number(read(pos + 8, 8).readBigUInt64BE()) : size);
      const body = pos + (size === 1 ? 16 : 8);
      if (next < body || next > end)
        throw Error("MP4 chưa hoàn chỉnh: " + path);
      if (!inMovie && type === "moov") boxes(body, next, true);
      if (!inMovie && type === "mdat" && next > body) media = true;
      if (inMovie && type === "mvhd") {
        const v1 = read(body, 1)[0] === 1;
        const scale = v1 ? 20 : 12;
        const len = v1 ? 32 : 20;
        if (next - body < len)
          throw Error("MP4 thiếu thông tin thời lượng: " + path);
        const data = read(body, len);
        duration =
          (v1
            ? Number(data.readBigUInt64BE(scale + 4))
            : data.readUInt32BE(scale + 4)) / data.readUInt32BE(scale);
      }
      pos = next;
    }
  }
  try {
    boxes(0, fstatSync(fd).size, false);
  } finally {
    closeSync(fd);
  }
  if (!media || !Number.isFinite(duration) || duration <= 0)
    throw Error("MP4 thiếu dữ liệu hoặc thời lượng: " + path);
  return Math.max(1, Math.round(duration));
}

async function scan(cache, check) {
  const ids = new Set(
    JSON.parse(git("show", "HEAD:public/library.json")).map((p) => p.id),
  );
  const changes = [];
  for (const folder of ["pilot", "lessons"]) {
    const dir = "public/" + folder;
    if (lstatSync(dir).isSymbolicLink())
      throw Error("Không đồng bộ thư mục liên kết: " + dir);
    for (const name of readdirSync(dir).filter((n) => /\.mp4$/i.test(n))) {
      const id = name.slice(0, -4);
      const key = folder + "-" + id;
      const path = dir + "/" + name;
      if (
        !/^\d{2,}-\d{2,}$/.test(id) ||
        !ids.has(id) ||
        !name.endsWith(".mp4")
      ) {
        log(
          "Bỏ qua",
          path,
          "vì chưa có trang tương ứng trong commit main hoặc sai tên.",
        );
        continue;
      }
      const fingerprint = stamp(path);
      if (!check && cache[key]?.stamp === fingerprint) continue;
      const hash = await digest(path);
      if (stamp(path) !== fingerprint)
        throw Error("Tệp đang thay đổi: " + path);
      changes.push({
        key,
        path,
        hash,
        stamp: fingerprint,
        previous: cache[key]?.hash,
      });
    }
  }
  return changes;
}

function getIndex() {
  const data = api("contents/" + file + "?ref=" + branch);
  const index = JSON.parse(Buffer.from(data.content, "base64").toString());
  if (!index["pilot-16-02"]) throw Error("Chỉ mục video không hợp lệ.");
  return { index, sha: data.sha };
}

function saveIndex(index, sha) {
  const content = Buffer.from(JSON.stringify(index, null, 1) + "\n").toString(
    "base64",
  );
  api("contents/" + file, {
    method: "PUT",
    body: {
      branch,
      sha,
      message: "Update AI Atlas video index",
      content,
    },
  });
}

export function repository(request = api) {
  let releases;
  return function upload({ key, hash, path }) {
    if (!releases) {
      releases = request("releases?per_page=10")
        .filter((r) => /^media-v[1-9]\d*$/.test(r.tag_name) && !r.draft)
        .sort(
          (a, b) => Number(b.tag_name.slice(7)) - Number(a.tag_name.slice(7)),
        );
    }
    const original = releases
      .find((r) => r.tag_name === "media-v1")
      ?.assets.find((a) => a.name === key + ".mp4");
    if (
      original?.state === "uploaded" &&
      original.digest === "sha256:" + hash &&
      original.size === lstatSync(path).size
    )
      return 1;
    const name = key + "-" + hash + ".mp4";
    let release = releases.find((r) =>
      r.assets.some((a) => a.name === name && a.state === "uploaded"),
    );
    if (!release) {
      release = releases[0];
      if (!release) throw Error("Không tìm thấy release media.");
      const version = Number(release.tag_name.slice(7));
      if (
        version === 1 ||
        release.immutable ||
        release.assets.length >= 1000 ||
        release.assets.some((a) => a.name === name)
      ) {
        const tag = "media-v" + (version + 1);
        release = request("releases", {
          body: {
            tag_name: tag,
            target_commitish: "main",
            name: "AI Atlas · " + tag,
            make_latest: "false",
          },
        });
        releases.unshift(release);
      }
      const asset = request("releases/" + release.id + "/assets?name=" + name, {
        mp4: path,
      });
      release.assets.push(asset);
    }
    const asset = release.assets.find((a) => a.name === name);
    if (
      asset?.state !== "uploaded" ||
      asset.digest !== "sha256:" + hash ||
      asset.size !== lstatSync(path).size
    )
      throw Error("Xác minh thất bại: " + name);
    return Number(release.tag_name.slice(7));
  };
}

export function publish(changes, { index, sha }, upload, save, check) {
  const pending = changes.filter((c) => index[c.key]?.[1] !== c.hash);
  if (!pending.length) return 0;
  if (check) {
    for (const { path } of pending) log("Cần đồng bộ", path);
    return pending.length;
  }
  for (const change of pending) {
    const { key, previous, path } = change;
    if (previous && index[key]?.[1] !== previous)
      throw Error("Video đã đổi trên máy khác, kiểm tra lại: " + key);
    change.duration = seconds(path);
  }
  for (const [i, change] of pending.entries()) {
    log(i + 1, "/", pending.length, change.path);
    const version = upload(change);
    if (stamp(change.path) !== change.stamp)
      throw Error("Tệp đã đổi khi tải: " + change.path);
    index[change.key] = [version, change.hash, change.duration];
  }
  save(index, sha);
  return pending.length;
}

async function main() {
  const [command, remote, url] = process.argv.slice(2);
  if (command === "install") return install();
  const check = command === "check";
  if (!check && command !== "push")
    throw Error("Dùng media:install hoặc media:check.");
  if (
    !check &&
    !matchesPush(
      remote,
      url,
      git("branch", "--show-current"),
      readFileSync(0, "utf8"),
    )
  )
    return;
  const path = gitPath("atlas-videos.json");
  const cache = existsSync(path) ? json(path) : {};
  const changes = await scan(cache, check);
  if (!changes.length) return log("Không có video thay đổi.");
  const n = publish(changes, getIndex(), repository(), saveIndex, check);
  if (check && n) return log("Có", n, "video khác chỉ mục. Chưa tải lên.");
  for (const change of changes)
    cache[change.key] = { stamp: change.stamp, hash: change.hash };
  const tmp = path + "." + process.pid;
  writeFileSync(tmp, JSON.stringify(cache));
  renameSync(tmp, path);
  log("Đã đối chiếu", changes.length, "video. Đã cập nhật", n);
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((e) => {
    log(e.message);
    process.exitCode = 1;
  });
}
