import {
  useState,
  useEffect,
  useRef,
  useMemo,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  FileText,
  Grid2X2,
  Image as ImageIcon,
  List,
  Menu,
  Moon,
  NotebookPen,
  Search,
  Sun,
  X,
  ZoomIn,
  PanelLeft,
  Shuffle,
  MessagesSquare,
  Layers,
  Video,
  Copy,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/geist-mono";
import "./style.css";
import {
  topics,
  interviews,
  titles,
  path,
  key,
  topicOf,
  fold,
  findPages,
  type Page,
} from "./library";
import { practice } from "./practice";
import { LessonVideo } from "./LessonVideo";

function useStored<T>(name: string, empty: T) {
  const id = "atlas:" + name;
  const [value, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(id) ?? "null") ?? empty;
    } catch {
      return empty;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(id, JSON.stringify(value));
    } catch {
      document.body.dataset.storage = "failed";
    }
  }, [value, id]);
  return [value, set] as const;
}
function useLibrary() {
  const [data, setData] = useState<Page[]>([]);
  const [error, setError] = useState(false);
  const [saved, save] = useStored<string[]>("saved", []);
  const [done, finish] = useStored<string[]>("done", []);
  const [notes, write] = useStored<Record<string, string>>("notes", {});
  const [recent, visit] = useStored<Record<number, string>>("recent", {});
  const [last, resume] = useStored("last", "");
  useEffect(() => {
    fetch("/library.json")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError(true));
  }, []);
  const pages = (b: number) => data.filter((p) => p.book === b);
  const link = (b: number) =>
    "#read/" + (recent[b] || key(b, [4, 8, 10, 14].includes(b) ? 1 : 2));
  const toggle = (id: string, isDone = false) =>
    (isDone ? finish : save)((items) =>
      items.includes(id) ? items.filter((x) => x !== id) : [id, ...items],
    );
  return {
    data,
    saved,
    done,
    notes,
    write,
    recent,
    visit,
    last,
    resume,
    pages,
    link,
    toggle,
    error,
  };
}
const Library = createContext<ReturnType<typeof useLibrary>>(null!);
const useBooks = () => useContext(Library);
const nav = [
  ["home", "Thư viện"],
  ["path", "Lộ trình"],
  ["interview", "Phỏng vấn"],
  ["saved", "Đã lưu"],
];
function Modal({
  children,
  close,
  kind = "",
}: {
  children: ReactNode;
  close: () => void;
  kind?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={kind}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>{children}</div>
    </dialog>
  );
}
function SearchBox({ close }: { close: () => void }) {
  const { data } = useBooks();
  const [query, setQuery] = useState("");
  const matches = useMemo(() => findPages(data, query), [query, data]);
  const [limit, more] = useState(20);
  return (
    <Modal kind="searchDialog" close={close}>
      <div className="entry">
        <Search />
        <input
          autoFocus
          placeholder="Tìm trong thư viện và bộ phỏng vấn…"
          aria-label="Từ khóa"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            more(20);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches[0]) {
              location.hash = "read/" + matches[0].id;
              close();
            }
          }}
        />
        <button aria-label="Đóng" onClick={close}>
          <X />
        </button>
      </div>
      <div className="results">
        {!fold(query) ? (
          <>
            <p>Gợi ý tìm kiếm</p>
            {[
              "Transformer",
              "Gradient descent",
              "RAG",
              "Python",
              "SQL",
              "System Design",
            ].map((q) => (
              <button className="outline" key={q} onClick={() => setQuery(q)}>
                {q}
              </button>
            ))}
          </>
        ) : (
          <>
            <p>
              {matches.length
                ? matches.length + " trang phù hợp"
                : "Không tìm thấy trang phù hợp. Hãy thử từ khóa ngắn hơn."}
            </p>
            {matches.slice(0, limit).map((p) => (
              <a
                className="result"
                key={p.id}
                href={"#read/" + p.id}
                onClick={close}
              >
                <FileText />
                <div>
                  <strong>{p.title}</strong>
                  <small>
                    {titles[p.book]} · Trang {p.number}
                  </small>
                  {p.text
                    .split("\n")
                    .find((l) => fold(l).includes(fold(query)))
                    ?.slice(0, 130)}
                </div>
              </a>
            ))}
            {matches.length > limit && (
              <button className="outline" onClick={() => more(limit + 30)}>
                Xem thêm
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
function App() {
  const book = useLibrary();
  const [hash, setHash] = useState(location.hash);
  const [dark, setDark] = useStored("dark", false);
  const [search, showSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const [route, arg] = hash.slice(1).split("/");
  const page = book.data.find((p) => p.id === arg);
  const active = page
    ? interviews.includes(page.book)
      ? "interview"
      : "home"
    : route === "topic" || !route
      ? "home"
      : route;
  useEffect(() => {
    function change() {
      setHash(location.hash);
      showSearch(false);
      setMenu(false);
      window.scrollTo(0, 0);
    }
    function keydown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) showSearch(true);
      }
      if (e.key === "Escape") setMenu(false);
    }
    window.addEventListener("hashchange", change);
    window.addEventListener("keydown", keydown);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", keydown);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    document.title =
      (page?.title ??
        topics[route === "topic" ? Number(arg) : -1]?.name ??
        nav.find(([r]) => r === route)?.[1] ??
        "Thư viện kiến thức AI") + " · AI Atlas";
  }, [page, hash]);
  const home = !route || route === "home";
  return (
    <Library.Provider value={book}>
      <header>
        <div className="wrap bar">
          <a className="brand" href="#home">
            <img width="35" height="35" alt="" src="/atlas.svg" />
            AI Atlas
          </a>
          <nav className={menu ? "open" : ""}>
            {nav.map(([id, title]) => (
              <a
                key={id}
                href={"#" + id}
                aria-current={active === id ? "page" : undefined}
                onClick={() => setMenu(false)}
              >
                {title}
              </a>
            ))}
          </nav>
          <div className="actions">
            {!home && (
              <button
                className="icon"
                title="Tìm kiếm (Ctrl K)"
                onClick={() => showSearch(true)}
              >
                <Search />
              </button>
            )}
            <button
              className="icon"
              title={dark ? "Giao diện sáng" : "Giao diện tối"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {!page && (
              <a
                className="primary"
                href={book.last ? "#read/" + book.last : book.link(16)}
              >
                {book.last ? "Tiếp tục học" : "Bắt đầu học"}{" "}
                <ArrowRight size={16} />
              </a>
            )}
            <button
              className="icon menu"
              aria-expanded={menu}
              aria-label="Menu"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {book.error ? (
        <main className="wrap section">
          Không tải được thư viện.{" "}
          <button className="outline" onClick={() => location.reload()}>
            Tải lại
          </button>
        </main>
      ) : home ? (
        <Home onSearch={() => showSearch(true)} />
      ) : !book.data.length ? (
        <div className="wrap section">Đang mở thư viện…</div>
      ) : (route === "read" || route === "video") && page ? (
        <Reader page={page} key={page.id} videoLink={route === "video"} />
      ) : route === "topic" && topics[+arg] ? (
        <Topic index={+arg} />
      ) : route === "path" ? (
        <Roadmap />
      ) : route === "interview" ? (
        <Interview />
      ) : route === "saved" ? (
        <Saved />
      ) : (
        <main className="wrap section">
          <a href="#home">Về thư viện</a>
        </main>
      )}
      {search && <SearchBox close={() => showSearch(false)} />}
      <div className="warning">
        Trình duyệt không lưu được thay đổi. Hãy kiểm tra dung lượng và quyền
        lưu trữ.
      </div>
    </Library.Provider>
  );
}
function Art({ i }: { i: number }) {
  return (
    <span
      aria-hidden
      className="art"
      style={{
        backgroundPosition: (i % 3) * 50 + "% " + (i > 2 ? 100 : 0) + "%",
      }}
    />
  );
}
function Home({ onSearch }: { onSearch: () => void }) {
  const [list, setList] = useStored("list", false);
  const { data } = useBooks();
  return (
    <main>
      <section className="hero">
        <h1>Thư viện kiến thức AI</h1>
        <p>Ôn tập kiến thức nền tảng và chuẩn bị cho phỏng vấn kỹ thuật.</p>
        <button className="search" onClick={onSearch}>
          <Search size={21} />
          Tìm chủ đề, kiến thức, câu hỏi phỏng vấn…
          <kbd>{navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} K</kbd>
        </button>
      </section>
      <div className="wrap section">
        <div className="between">
          <h2>Chủ đề ôn tập</h2>
          <div className="switch">
            <button
              onClick={() => setList(false)}
              aria-pressed={!list}
              title="Dạng lưới"
            >
              <Grid2X2 />
            </button>
            <button
              onClick={() => setList(true)}
              aria-pressed={list}
              title="Dạng danh sách"
            >
              <List />
            </button>
          </div>
        </div>
        <div className={list ? "cards rows" : "cards"}>
          {topics.map((t, i) => (
            <a key={i} className={"topic theme" + i} href={"#topic/" + i}>
              <Art i={i} />
              <h3>{t.name}</h3>
              <p>{t.desc}</p>
              <div className="meta">
                <BookOpen />
                {t.books.length} tài liệu
                <span />{" "}
                {data.length
                  ? data.filter((p) => t.books.includes(p.book)).length
                  : "…"}{" "}
                trang
              </div>
              <ArrowUpRight className="go" size={18} />
            </a>
          ))}
        </div>
        <div className="between lower">
          <h2>Bộ câu hỏi phỏng vấn</h2>
          <a href="#interview">
            Luyện phỏng vấn <ArrowRight />
          </a>
        </div>
        <BookList ids={interviews} />
      </div>
    </main>
  );
}
function BookList({ ids }: { ids: number[] }) {
  const { pages, link, done, recent } = useBooks();
  return (
    <div className="books">
      {ids.map((id) => {
        const all = pages(id),
          n = all.filter((p) => done.includes(p.id)).length;
        return (
          <a key={id} href={link(id)}>
            {n > 0 && n === all.length ? (
              <CircleCheck className="green" />
            ) : interviews.includes(id) ? (
              <MessagesSquare />
            ) : (
              <BookOpen />
            )}
            <div>
              <strong>{titles[id]}</strong>
              <small>
                {all.length} trang{n ? " · Đã ôn " + n : ""}
                {recent[id]
                  ? " · Đọc tiếp trang " + Number(recent[id].slice(-2))
                  : ""}
              </small>
            </div>
            <ChevronRight />
          </a>
        );
      })}
    </div>
  );
}
function Heading({
  title,
  desc,
  art,
}: {
  title: string;
  desc: string;
  art?: number;
}) {
  return (
    <div className="heading">
      {art !== undefined && <Art i={art} />}
      <a className="back" href="#home">
        <ArrowLeft />
        Thư viện
      </a>
      <h1>{title}</h1>
      <p>{desc}</p>
    </div>
  );
}
function Topic({ index }: { index: number }) {
  const t = topics[index];
  return (
    <main className="inner">
      <Heading title={t.name} desc={t.desc} art={index} />
      <BookList ids={t.books} />
    </main>
  );
}
function Roadmap() {
  const { done, data } = useBooks();
  return (
    <main className="inner">
      <Heading
        title="Lộ trình ôn tập"
        desc={
          "Đã ôn " +
          done.length +
          " / " +
          data.length +
          " trang. Bạn có thể chọn bất kỳ phần nào phù hợp với khóa luận."
        }
      />
      <progress value={done.length} max={data.length} />
      {path.map(([name, description, ...ids], i) => (
        <section className="step" key={i}>
          <h2>
            {i + 1}. {name}
          </h2>
          <p>{description}</p>
          <BookList ids={ids} />
        </section>
      ))}
    </main>
  );
}
function Saved() {
  const { data, saved, notes, toggle } = useBooks();
  const ids = Array.from(
    new Set([...saved, ...Object.keys(notes).filter((k) => notes[k].trim())]),
  );
  return (
    <main className="inner">
      <Heading
        title="Đã lưu"
        desc="Trang đánh dấu và ghi chú của bạn trên trình duyệt này."
      />
      {ids.length === 0 ? (
        <div className="empty">
          <Bookmark />
          <h3>Chưa có trang nào được lưu</h3>
          <a className="primary" href="#home">
            Khám phá thư viện
          </a>
        </div>
      ) : (
        ids.map((id) => {
          const p = data.find((p) => p.id === id);
          return (
            p && (
              <div className="saved" key={id}>
                <a href={"#read/" + id}>
                  <strong>{p.title}</strong>
                  <small>
                    {titles[p.book]} · Trang {p.number}
                  </small>
                  {notes[id] && <p>{notes[id]}</p>}
                </a>
                <button
                  className="icon"
                  aria-label={saved.includes(id) ? "Bỏ lưu" : "Lưu trang"}
                  onClick={() => toggle(id)}
                >
                  <Bookmark
                    fill={saved.includes(id) ? "currentColor" : "none"}
                  />
                </button>
              </div>
            )
          );
        })
      )}
    </main>
  );
}

function Interview() {
  const [book, choose] = useState(-1);
  const [active, pick] = useState(0);
  const [answer, reveal] = useState(false);
  const pool = practice.filter(
    ([id]) => book < 0 || Number(id.slice(0, 2)) === book,
  );
  const [id, q, a] = pool[active];
  function move(n: number) {
    reveal(false);
    pick((n + pool.length) % pool.length);
  }
  return (
    <main className="inner">
      <Heading
        title="Phỏng vấn chuyên môn"
        desc="Thử trả lời thành tiếng trước khi mở gợi ý. Bạn có thể đối chiếu với trang tài liệu đi kèm."
      />
      <div className="filters">
        {[-1, ...interviews].map((b, i) => (
          <button
            key={b}
            className={book === b ? "primary" : "outline"}
            onClick={() => {
              choose(b);
              move(0);
            }}
          >
            {
              ["Tất cả", "GenAI", "RAG", "Agentic AI", "System Design", "SQL"][
                i
              ]
            }
          </button>
        ))}
      </div>
      <section className="exercise" key={id + q}>
        <div className="between">
          <small>
            {titles[Number(id.slice(0, 2))]} · {active + 1}/{pool.length}
          </small>
          <button
            title="Câu ngẫu nhiên"
            className="icon"
            onClick={() =>
              move(active + 1 + Math.floor(Math.random() * (pool.length - 1)))
            }
          >
            <Shuffle />
          </button>
        </div>
        <h2>{q}</h2>
        {answer && (
          <div className="answer">
            {a
              .split("\n")
              .map((s, i) =>
                s.startsWith("SELECT") ? (
                  <pre key={i}>{s}</pre>
                ) : (
                  <p key={i}>{s}</p>
                ),
              )}
            <a href={"#read/" + id}>
              Xem trang tài liệu <ArrowUpRight />
            </a>
          </div>
        )}
        <div className="between">
          <button className="primary" onClick={() => reveal(!answer)}>
            {answer ? "Ẩn gợi ý" : "Xem gợi ý trả lời"}
          </button>
          <div className="actions">
            <button
              className="icon outline"
              title="Câu trước"
              onClick={() => move(active - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon outline"
              title="Câu tiếp theo"
              onClick={() => move(active + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      <h2>Bộ câu hỏi gốc</h2>
      <p>
        {book === 19
          ? "Mỗi trang tình huống gồm câu hỏi chính, phần trả lời và các câu hỏi tiếp nối."
          : "Mở tài liệu để đọc cả trang hoặc chọn “Từng câu” để xem riêng từng phần, bao gồm cả bảng và sơ đồ."}
      </p>
      <BookList ids={book === -1 ? interviews : [book]} />
    </main>
  );
}
function Focus({ page: p }: { page: Page }) {
  const [index, select] = useState(0);
  const [x, y, r, d] = p.regions[index];
  return (
    <section className="focus">
      <div className="between">
        <button
          className="icon"
          disabled={!index}
          title="Phần trước"
          onClick={() => select(index - 1)}
        >
          <ChevronLeft />
        </button>
        <strong>
          Phần {index + 1} / {p.regions.length} trên trang
        </strong>
        <button
          className="icon"
          disabled={index === p.regions.length - 1}
          title="Phần sau"
          onClick={() => select(index + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <svg
        viewBox={[x, y, r - x, d - y].join(" ")}
        role="img"
        aria-label={p.title + " · Phần " + (index + 1)}
      >
        <image href={"/pages/" + p.id + ".png"} width="773" height="997" />
      </svg>
      <small>
        Các phần được tách tự động. Nếu nội dung bị cắt, hãy mở ảnh gốc để đối
        chiếu.
      </small>
    </section>
  );
}
function Reader({ page: p, videoLink }: { page: Page; videoLink: boolean }) {
  const { saved, done, notes, write, toggle, visit, resume, pages } =
    useBooks();
  const { id, book: b, number: n } = p;
  const all = pages(b),
    i = topicOf(b),
    total = all.length;
  const [drawer, open] = useState(false);
  const [zoom, enlarge] = useState(false);
  const [mode, setMode] = useStored("readerMode", "image");
  const changeMode = (value: string) => {
    setMode(value);
    if (videoLink && value !== "video") location.replace("#read/" + id);
  };
  useEffect(() => {
    if (videoLink) setMode("video");
  }, [videoLink]);
  const movie = videoLink || mode === "video",
    text = mode === "text",
    focus = mode === "focus" && p.regions.length > 0;
  const [copied, copy] = useState(false);
  const current = useRef<HTMLAnchorElement>(null);
  const isSaved = saved.includes(id),
    isDone = done.includes(id);
  const src = "/pages/" + id + ".png";
  const question = practice.find((row) => row[0] === id);
  useEffect(() => {
    visit((r) => ({ ...r, [b]: id }));
    resume(id);
    const el = current.current;
    if (el && el.offsetTop > el.parentElement!.clientHeight - 80)
      el.parentElement!.scrollTop = el.offsetTop - 135;
    function next(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLVideoElement ||
        e.target instanceof HTMLInputElement ||
        document.querySelector("dialog[open]")
      )
        return;
      const j =
        e.key === "ArrowRight" ? n + 1 : e.key === "ArrowLeft" ? n - 1 : 0;
      if (j > 0 && j <= total) location.hash = "read/" + key(b, j);
    }
    window.addEventListener("keydown", next);
    return () => window.removeEventListener("keydown", next);
  }, []);
  const contents = (
    <div className="contents">
      <a className="back" href={i < 0 ? "#interview" : "#topic/" + i}>
        <ArrowLeft />
        {i < 0 ? "Phỏng vấn" : topics[i].name}
      </a>
      <h3>{titles[b]}</h3>
      {all.map((row) => (
        <a
          key={row.id}
          href={"#read/" + row.id}
          ref={row.id === id ? current : undefined}
          aria-current={row.id === id ? "page" : undefined}
          onClick={() => open(false)}
        >
          <span>{done.includes(row.id) ? <Check /> : row.number}</span>
          {row.title}
        </a>
      ))}
    </div>
  );
  return (
    <main className="reader">
      <aside className="left">{contents}</aside>
      <article>
        <div className="between">
          <button className="showToc back" onClick={() => open(true)}>
            <PanelLeft />
            Mục lục
          </button>
          <small>
            Trang {n} / {total}
          </small>
          <div className="actions">
            <button
              title="Trang trước"
              className="icon"
              disabled={n === 1}
              onClick={() => (location.hash = "read/" + key(b, n - 1))}
            >
              <ChevronLeft />
            </button>
            <button
              title="Trang sau"
              className="icon"
              disabled={n === total}
              onClick={() => (location.hash = "read/" + key(b, n + 1))}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <h1>{p.title}</h1>
        <div className="between toolbar">
          <div className="switch">
            <button
              onClick={() => changeMode("image")}
              aria-pressed={!text && !focus && !movie}
            >
              <ImageIcon />
              Ảnh gốc
            </button>
            <button onClick={() => changeMode("text")} aria-pressed={text}>
              <FileText />
              Văn bản
            </button>
            <button onClick={() => changeMode("video")} aria-pressed={movie}>
              <Video />
              Video
            </button>
            {!!p.regions.length && (
              <button onClick={() => changeMode("focus")} aria-pressed={focus}>
                <Layers />
                Từng câu
              </button>
            )}
          </div>
          <div className="actions">
            <button
              title={isSaved ? "Bỏ lưu" : "Lưu trang"}
              className="icon"
              onClick={() => toggle(id)}
            >
              <Bookmark fill={isSaved ? "currentColor" : "none"} />
            </button>
            <button
              className="icon"
              title="Phóng to ảnh"
              onClick={() => enlarge(true)}
            >
              <ZoomIn />
            </button>
          </div>
        </div>
        {movie ? (
          <LessonVideo id={id} title={p.title} />
        ) : focus ? (
          <Focus page={p} />
        ) : text ? (
          <section className="transcript">
            <div className="between">
              <small>
                {b === 4
                  ? "Văn bản đi kèm tài liệu"
                  : p.edited
                    ? "Nội dung biên tập từ ảnh gốc."
                    : "Văn bản OCR có thể sai dấu, công thức và thứ tự trong bảng. Hãy đối chiếu với ảnh gốc."}
              </small>
              <button
                className="icon"
                title="Sao chép"
                onClick={async () => {
                  await navigator.clipboard.writeText(p.text);
                  copy(true);
                  setTimeout(() => copy(false), 1600);
                }}
              >
                {copied ? <Check /> : <Copy />}
              </button>
            </div>
            {p.text.split("\n").map((line, j) => (
              <div
                key={j}
                className={
                  line.endsWith("?") ||
                  line.startsWith("📌") ||
                  (p.edited && /^\d+\. /.test(line))
                    ? "emphasis"
                    : line.startsWith("•")
                      ? "bullet"
                      : ""
                }
              >
                {b === 3 && /^SELECT\b/i.test(line) ? <pre>{line}</pre> : line}
              </div>
            ))}
          </section>
        ) : (
          <button
            className="sheet"
            onClick={() => enlarge(true)}
            title="Phóng to ảnh"
          >
            <img alt={p.title} src={src} />
          </button>
        )}
        <div className="between bottom">
          {n > 1 ? (
            <a className="outline" href={"#read/" + key(b, n - 1)}>
              <ChevronLeft />
              Trang trước
            </a>
          ) : (
            <span />
          )}
          {n < total ? (
            <a className="primary" href={"#read/" + key(b, n + 1)}>
              Trang tiếp <ArrowRight />
            </a>
          ) : (
            <a className="primary" href="#path">
              Về lộ trình
            </a>
          )}
        </div>
      </article>
      <aside className="right">
        <h3>
          <Layers />
          Tiến độ tài liệu
        </h3>
        <progress
          value={all.filter((row) => done.includes(row.id)).length}
          max={total}
        />
        <small>
          {all.filter((row) => done.includes(row.id)).length} / {total} trang đã
          ôn
        </small>
        <button
          className={isDone ? "outline green" : "primary"}
          onClick={() => toggle(id, true)}
        >
          <CircleCheck />
          {isDone ? "Đã ôn trang này" : "Đánh dấu đã ôn"}
        </button>
        {question && (
          <details>
            <summary>{question[1]}</summary>
            <p>{question[2]}</p>
          </details>
        )}
        <label htmlFor="note">
          <NotebookPen />
          Ghi chú của bạn
        </label>
        <textarea
          id="note"
          placeholder="Viết điều cần nhớ…"
          value={notes[id] ?? ""}
          onChange={(e) => write({ ...notes, [id]: e.target.value })}
        />
        <small>Tự lưu trên trình duyệt này</small>
      </aside>
      {drawer && (
        <Modal close={() => open(false)} kind="drawer">
          <button
            className="icon close"
            title="Đóng"
            onClick={() => open(false)}
          >
            <X />
          </button>
          {contents}
        </Modal>
      )}
      {zoom && (
        <Modal close={() => enlarge(false)} kind="zoom">
          <button
            className="icon close"
            title="Đóng"
            onClick={() => enlarge(false)}
          >
            <X />
          </button>
          <img alt={p.title} src={src} />
        </Modal>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
