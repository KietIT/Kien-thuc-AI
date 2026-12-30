import { useState, useRef, useEffect } from "react";
import { Lightbulb, RotateCcw } from "lucide-react";
import durations from "./lessonTimes.json";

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

export function LessonVideo({ id, title }: LessonProps) {
  const [short, setShort] = useState(false);
  const lengths = (durations as Record<string, number[]>)[id];
  const hasPilot = Boolean(lengths);
  const pilot = hasPilot && !short;
  return (
    <>
      {hasPilot && (
        <div
          className="lessonVersions"
          role="group"
          aria-label="Phiên bản bài giảng"
        >
          <button aria-pressed={pilot} onClick={() => setShort(false)}>
            Học chi tiết · {time(lengths[0])}
          </button>
          <button aria-pressed={!pilot} onClick={() => setShort(true)}>
            Ôn nhanh · {time(lengths[1])}
          </button>
        </div>
      )}
      <Player key={id + String(pilot)} id={id} title={title} pilot={pilot} />
    </>
  );
}

function Player({ id, title, pilot }: LessonProps & { pilot: boolean }) {
  const player = useRef<HTMLVideoElement>(null);
  const [cues, setCues] = useState<Cue[]>([]);
  const [current, update] = useState(0);
  const [error, fail] = useState(false);
  const [missing, report] = useState(false);
  const [speed, setSpeed] = useState(1);
  const source = (pilot ? "/pilot/" : "/lessons/") + id;
  const videoUrl = import.meta.env.ATLAS_REMOTE_MEDIA
    ? "https://github.com/KietIT/Kien-thuc-AI/releases/download/media-v1/" +
      (pilot ? "pilot-" : "lessons-") + id + ".mp4"
    : source + ".mp4";
  const key = (pilot ? "atlas:pilot:" : "atlas:seminar:") + id;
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
            const rate = Number(localStorage.getItem("atlas:speed"));
            if (rate >= 0.5 && rate <= 2) v.playbackRate = rate;
          } catch {}
          fail(false);
        }}
        onRateChange={({ currentTarget: v }) => {
          setSpeed(v.playbackRate);
          try {
            localStorage.setItem("atlas:speed", String(v.playbackRate));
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
            {[...new Set([0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, speed])]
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
