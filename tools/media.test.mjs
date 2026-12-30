import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, statSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  matchesPush,
  digest,
  stamp,
  seconds,
  publish,
  repository,
} from "./media.mjs";

test("main with and without code changes", () => {
  const url = "https://github.com/KietIT/Kien-thuc-AI.git";
  assert(matchesPush("origin", url, "main", ""));
  assert(
    matchesPush(
      "origin",
      url,
      "main",
      "refs/heads/main abc refs/heads/main def\n",
    ),
  );
  assert(
    !matchesPush(
      "origin",
      url,
      "main",
      "refs/heads/dev abc refs/heads/dev def\n",
    ),
  );
  assert(!matchesPush("origin", url, "dev", ""));
  assert(!matchesPush("origin", url + ".other", "main", ""));
  assert(!matchesPush("fork", url, "main", ""));
});

// Minimal ISO BMFF boxes. No GitHub credentials, real files or network required.
async function sample(t) {
  const dir = mkdtempSync(join(tmpdir(), "atlas-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "16-02.mp4");
  const data = Buffer.alloc(45);
  data.writeUInt32BE(36, 0);
  data.write("moov", 4);
  data.writeUInt32BE(28, 8);
  data.write("mvhd", 12);
  data.writeUInt32BE(1000, 28);
  data.writeUInt32BE(15000, 32);
  data.writeUInt32BE(9, 36);
  data.write("mdat", 40);
  writeFileSync(path, data);
  return {
    key: "pilot-16-02",
    hash: await digest(path),
    path,
    stamp: stamp(path),
  };
}

function mockStore(c, corrupt = false, full = false) {
  const state = { uploads: 0, created: 0 };
  const release = { id: 1, tag_name: "media-v1", assets: [] };
  const releases = full
    ? [{ id: 2, tag_name: "media-v2", assets: Array(1000).fill({}) }, release]
    : [release];
  const upload = repository((endpoint, options) => {
    if (endpoint.startsWith("releases?")) return releases;
    if (endpoint === "releases") {
      state.created++;
      assert.equal(options.body.tag_name, full ? "media-v3" : "media-v2");
      return { id: full ? 3 : 2, tag_name: options.body.tag_name, assets: [] };
    }
    assert.equal(options.mp4, c.path);
    state.uploads++;
    return {
      name: endpoint.split("=")[1],
      state: "uploaded",
      size: statSync(c.path).size,
      digest: "sha256:" + (corrupt ? "bad" : c.hash),
    };
  });
  return { upload, state };
}

test("new video and replacement, one index update after verification, no reupload", async (t) => {
  const c = await sample(t);
  const { upload, state } = mockStore(c);
  const current = { index: { [c.key]: [1, "old", 10] }, sha: "old-sha" };
  const batch = [c, { ...c, key: "lessons-16-02" }];
  let saves = 0;
  const save = (index, sha) => {
    saves++;
    assert.equal(sha, "old-sha");
    assert.deepEqual(index[c.key], [2, c.hash, 15]);
    assert.deepEqual(index["lessons-16-02"], [2, c.hash, 15]);
  };
  assert.equal(publish(batch, current, upload, save, false), 2);
  assert.equal(publish(batch, current, upload, save, false), 0);
  assert.equal(saves, 1);
  assert.equal(upload(c), 2);
  assert.deepEqual(state, { uploads: 2, created: 1 });
});

test("failed upload, conflicting version and incomplete MP4 leave index alone", async (t) => {
  const c = await sample(t);
  const { upload } = mockStore(c, true);
  const current = { index: { [c.key]: [1, "old", 10] } };
  const save = () => assert.fail("Unexpected publication");
  assert.throws(() => publish([c], current, upload, save, false), /Xác minh/);
  assert.throws(
    () => publish([{ ...c, previous: "other" }], current, upload, save, false),
    /máy khác/,
  );
  assert.equal(current.index[c.key][1], "old");
  writeFileSync(c.path, "xyz");
  assert.throws(() => seconds(c.path), /chưa hoàn chỉnh/);
});

test("full release rolls over, unchanged content skipped in check mode", async (t) => {
  const c = await sample(t);
  const { upload, state } = mockStore(c, false, true);
  assert.equal(publish([c], { index: {} }, upload, assert.fail, true), 1);
  assert.equal(state.uploads, 0);
  assert.equal(upload(c), 3);
});
