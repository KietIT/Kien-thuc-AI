import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Lightbulb, RotateCcw } from "lucide-react";
import durations from "./lessonTimes.json";
import detailedMedia from "./detailedMedia.json";

type Cue = {
  start: number;
  end: number;
  text: string;
  region: number | null;
  chapter?: string;
  board?: string[];
  step?: number;
  illustration?: string;
  lead?: number;
};
function time(t: number) {
  return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
}

type LessonProps = { id: string; title: string };
type Asset = [release: number, digest: string, seconds: number];
type VideoIndex = Record<string, Asset | undefined>;
const remote = import.meta.env.ATLAS_REMOTE_MEDIA;

async function loadIndex(): Promise<VideoIndex> {
  const response = await fetch(
    "https://raw.githubusercontent.com/KietIT/Kien-thuc-AI/media-index/videos.json?v=" +
      Math.floor(Date.now() / 30000),
    { signal: AbortSignal.timeout(5000) },
  );
  if (!response.ok) throw Error("Video index unavailable");
  const index: VideoIndex = await response.json();
  for (const row of Object.values(index)) {
    if (
      !Array.isArray(row) ||
      !Number.isSafeInteger(row[0]) ||
      row[0] < 1 ||
      !/^[a-f0-9]{64}$/.test(row[1]) ||
      !Number.isFinite(row[2]) ||
      row[2] <= 0
    )
      throw Error("Invalid video index");
  }
  return index;
}

let lastIndex: VideoIndex = {};

export function LessonVideo({ id, title }: LessonProps) {
  const [short, setShort] = useState(false);
  const [index, setIndex] = useState<VideoIndex | null>(remote ? null : {});
  useEffect(() => {
    if (!remote) return;
    let active = true;
    loadIndex()
      .then((data) => {
        if (active) {
          lastIndex = data;
          setIndex(data);
        }
      })
      .catch(() => {
        if (active) setIndex(lastIndex);
      });
    return () => {
      active = false;
    };
  }, [id]);
  if (!index) return <p role="status">Đang tải video…</p>;
  const lengths = (durations as Record<string, number[]>)[id];
  // Use the matching narration if the live index times out or is still on v1.
  const live = index["pilot-" + id];
  const bundled = (detailedMedia as Record<string, string>)[id];
  const detailed: Asset | undefined =
    remote && bundled && (!live || live[0] === 1)
      ? [2, bundled, lengths[0]]
      : live;
  const quick = index["lessons-" + id];
  const hasPilot = Boolean(lengths || detailed);
  const both = hasPilot && Boolean(lengths || quick);
  const pilot = hasPilot && (!both || !short);
  const asset = pilot ? detailed : quick;
  return (
    <>
      {both && (
        <div
          className="lessonVersions"
          role="group"
          aria-label="Phiên bản bài giảng"
        >
          <button aria-pressed={pilot} onClick={() => setShort(false)}>
            Học chi tiết · {time(detailed?.[2] ?? lengths[0])}
          </button>
          <button aria-pressed={!pilot} onClick={() => setShort(true)}>
            Ôn nhanh · {time(quick?.[2] ?? lengths[1])}
          </button>
        </div>
      )}
      <Player
        key={id + String(pilot) + asset?.[1]}
        id={id}
        title={title}
        pilot={pilot}
        asset={asset}
      />
    </>
  );
}

function Player({
  id,
  title,
  pilot,
  asset,
}: LessonProps & { pilot: boolean; asset?: Asset }) {
  const player = useRef<HTMLVideoElement>(null);
  const [cues, setCues] = useState<Cue[]>([]);
  const [current, update] = useState(0);
  const [error, fail] = useState(false);
  const [missing, report] = useState(false);
  // The previous narration used 0.8×. Start the re-recorded lessons at 1×.
  const speedKey = pilot ? "atlas:speed:pilot:v2" : "atlas:speed";
  const [speed, setSpeed] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(speedKey));
      if (saved >= 0.5 && saved <= 2) return saved;
    } catch {}
    return 1;
  });
  useLayoutEffect(() => {
    const video = player.current;
    if (!video) return;
    video.preservesPitch = true;
    if (video.defaultPlaybackRate !== speed) video.defaultPlaybackRate = speed;
    if (video.playbackRate !== speed) video.playbackRate = speed;
  }, [speed]);
  const source = (pilot ? "/pilot/" : "/lessons/") + id;
  const version = asset?.[0] ?? 1;
  const suffix = version === 1 ? "" : "-" + asset?.[1];
  const videoUrl = remote
    ? "https://github.com/KietIT/Kien-thuc-AI/releases/download/media-v" +
      version +
      "/" +
      (pilot ? "pilot-" : "lessons-") +
      id +
      suffix +
      ".mp4"
    : source + ".mp4";
  const key = (pilot ? "atlas:pilot:" : "atlas:seminar:") + id + suffix;
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(source + ".json", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => setCues(data.cues))
      .catch(() => {
        if (!ctrl.signal.aborted) report(true);
      });
    return () => ctrl.abort();
  }, [source]);
  const tip = cues.find((c) => c.region === -1);
  function seek(t: number) {
    const video = player.current;
    if (!video) return;
    video.currentTime = t;
    video.play().catch(() => {
      if (video.error) fail(true);
    });
  }
  const active = cues.findIndex((c) => current >= c.start && current < c.end);
  const cueList = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = cueList.current;
    const row = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !row || list.matches(":focus-within,:hover")) return;
    const diff =
      row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (diff < 0 || diff + row.offsetHeight > list.clientHeight)
      list.scrollTop += diff - list.clientHeight / 3;
  }, [active]);
  const selected = cues[active];
  const chapters = cues.flatMap((cue, i) => {
    if (cue.lead && cue.region != null) {
      return [{ i, label: "Câu hỏi trên ảnh · " + (cue.region + 1) }];
    }
    if (!cue.chapter || cue.chapter === cues[i - 1]?.chapter) return [];
    let label = cue.chapter;
    if (cue.region != null && cue.region >= 0) {
      let last = cue.region;
      while (cues[i + last - cue.region + 1]?.chapter === cue.chapter) last++;
      label =
        "Câu hỏi trên ảnh · " +
        (cue.region + 1) +
        (last > cue.region ? "–" + (last + 1) : "");
    } else if (i > 0 && label === "Đọc tài liệu") {
      label = "Trở lại trang gốc · " + time(cue.start);
    }
    return [{ i, label }];
  });
  const currentChapter = chapters.filter((c) => c.i <= active).at(-1);
  return (
    <section className="lesson" aria-label={"Video bài giảng " + title}>
      <video
        ref={player}
        controls
        playsInline
        preload="metadata"
        aria-label={title}
        src={videoUrl}
        onLoadedMetadata={({ currentTarget: v }) => {
          try {
            const t = Number(localStorage.getItem(key));
            if (t > 0 && t < v.duration - 1) v.currentTime = t;
          } catch {}
          fail(false);
        }}
        onRateChange={({ currentTarget: v }) => {
          setSpeed(v.playbackRate);
          try {
            localStorage.setItem(speedKey, String(v.playbackRate));
          } catch {}
        }}
        onTimeUpdate={({ currentTarget: v }) => {
          update(v.currentTime);
          try {
            if (v.ended || v.currentTime >= v.duration - 0.8)
              localStorage.removeItem(key);
            else if (v.currentTime > 0)
              localStorage.setItem(key, String(v.currentTime));
          } catch {}
        }}
        onError={() => fail(true)}
      />
      {error ? (
        <p role="alert">
          Chưa tải được video.{" "}
          <button onClick={() => player.current?.load()}>Thử lại</button>
        </p>
      ) : (
        <div className="lessonTools">
          <button onClick={() => seek(0)}>
            <RotateCcw />
            Từ đầu
          </button>
          {tip && (
            <button onClick={() => seek(tip.start)}>
              <Lightbulb />
              Mẹo nhớ
            </button>
          )}
          <select
            aria-label="Tốc độ phát"
            value={speed}
            onChange={(e) => {
              if (player.current)
                player.current.playbackRate = Number(e.target.value);
            }}
          >
            {[...new Set([0.5, 0.75, 0.8, 0.9, 1, 1.25, 1.5, 1.75, 2, speed])]
              .sort((a, b) => a - b)
              .map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
          </select>
        </div>
      )}
      {missing && <small>Chưa tải được lời giảng.</small>}
      {chapters.length > 1 && (
        <div className="chapters">
          <label>
            <span>Chương</span>
            <select
              aria-label="Chọn chương bài giảng"
              value={currentChapter?.i ?? 0}
              onChange={(event) => seek(cues[Number(event.target.value)].start)}
            >
              {chapters.map(({ i, label }) => (
                <option value={i} key={i}>
                  {time(cues[i].start)} · {label}
                </option>
              ))}
            </select>
          </label>
          {selected?.board && (
            <ol className="boardSteps" aria-label="Các bước minh họa">
              {selected.board.map((line, step) => {
                const cue = cues.find(
                  (c) => c.chapter === selected.chapter && c.step === step,
                );
                return (
                  <li key={step}>
                    <button
                      aria-current={selected.step === step ? "step" : undefined}
                      onClick={() => cue && seek(cue.start)}
                    >
                      <span>{step + 1}</span>
                      {line}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          {selected?.illustration && selected.illustration !== id && (
            <a className="back" href={"#read/" + selected.illustration}>
              Trang liên hệ · {selected.chapter}
            </a>
          )}
        </div>
      )}
      {cues.length > 0 && (
        <div className="cues">
          <h3>Lời giảng</h3>
          <div ref={cueList} className="cueList">
            {cues.map(({ start, region, text, chapter, lead }, i) => (
              <button
                key={start}
                aria-current={active === i ? "true" : undefined}
                onClick={() => seek(start)}
              >
                <time>{time(start)}</time>
                <span>
                  {chapter &&
                    region === null &&
                    chapter !== cues[i - 1]?.chapter && (
                      <strong className="cueHeading">{chapter}</strong>
                    )}
                  {region === -1 && !pilot ? (
                    <strong>Mẹo nhớ · </strong>
                  ) : region !== null && region >= 0 ? (
                    <strong>Phần {region + 1} · </strong>
                  ) : null}
                  {lead && active === i && current < start + lead
                    ? "Đọc câu hỏi trên ảnh và thử trả lời…"
                    : text}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
