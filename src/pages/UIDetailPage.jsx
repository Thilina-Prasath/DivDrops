import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { detail, describe, getAllUIs } from "../services/api";
import { preview, download } from "../source";
import CodeBlock from "../components/CodeBlock";
import UICard from "../components/UICard";
function Frame({ source }) {
  const ref = useRef(),
    [status, set] = useState("Starting preview…");
  useEffect(() => {
    const timer = setTimeout(
      () => set("Preview timed out. Check the source and run again."),
      8000,
    );
    function receive(e) {
      if (
        e.source !== ref.current?.contentWindow ||
        e.origin !== "null" ||
        !["preview-ready", "preview-error"].includes(e.data)
      )
        return;
      clearTimeout(timer);
      set((old) =>
        e.data === "preview-error"
          ? "Script error. Check your edits."
          : old.startsWith("Script")
            ? old
            : "",
      );
    }
    window.addEventListener("message", receive);
    const frame = ref.current;
    const fit = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      const scale = Math.min(1, width / 820);
      frame.style.transform = "scale(" + scale + ")";
      frame.style.width = width / scale + "px";
      frame.style.height = height / scale + "px";
    });
    fit.observe(frame.parentElement);
    frame.srcdoc = preview(source);
    return () => {
      fit.disconnect();
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [source]);
  return (
    <>
      {status && <p role="status">{status}</p>}
      <div className="viewport">
        <iframe
          ref={ref}
          title="Interactive component"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          allow="camera 'none'; microphone 'none'; geolocation 'none'; clipboard-write 'none'"
        />
      </div>
    </>
  );
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Copied!");
  } catch {
    toast.error("Clipboard unavailable");
  }
}
function Playground({ ui }) {
  const [draft, edit] = useState(ui),
    [run, start] = useState({ source: ui, id: 0 }),
    [tab, select] = useState("html"),
    [editing, toggle] = useState(false);
  const panel = useRef(),
    tabs = ["html", "css", "js"],
    key = tab + "Code",
    code = draft[key] || "";
  function refresh(source) {
    start({ source, id: run.id + 1 });
  }
  return (
    <>
      <h1>{ui.title}</h1>
      <p>
        {ui.description} · {ui.views} views
      </p>
      <div className="actions">
        <button
          className="btn primary"
          onClick={() =>
            download(draft).catch(() => toast.error("Download failed"))
          }
        >
          Download ZIP
        </button>
        <button className="btn" onClick={() => copy(location.href)}>
          Share link
        </button>
      </div>
      <div className="desk">
        <section className="panel stage" ref={panel}>
          <div className="actions">
            <button className="btn primary" onClick={() => refresh(draft)}>
              Run
            </button>
            <button
              className="btn"
              onClick={() => {
                edit(ui);
                refresh(ui);
              }}
            >
              Reset
            </button>
            <button
              className="btn"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : panel.current
                      .requestFullscreen?.()
                      .catch(() => toast.error("Fullscreen unavailable"))
              }
            >
              Fullscreen
            </button>
          </div>
          <Frame key={run.id} source={run.source} />
        </section>
        <section className="panel editor">
          <div className="actions">
            <div role="tablist" aria-label="Source language">
              {tabs.map((t, i) => (
                <button
                  key={t}
                  id={t}
                  role="tab"
                  aria-controls="source"
                  className="btn"
                  aria-selected={tab === t}
                  tabIndex={tab === t ? 0 : -1}
                  onKeyDown={(e) => {
                    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                      const next =
                        tabs[(i + (e.key === "ArrowRight" ? 1 : 2)) % 3];
                      select(next);
                      document.getElementById(next).focus();
                    }
                  }}
                  onClick={() => select(t)}
                >
                  {t === "js" ? "JavaScript" : t.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="btn" onClick={() => toggle(!editing)}>
              {editing ? "Highlight" : "Edit"}
            </button>
            <button className="btn" onClick={() => copy(code)}>
              Copy
            </button>
          </div>
          <div role="tabpanel" id="source" aria-labelledby={tab}>
            {editing ? (
              <textarea
                aria-label={"Edit " + tab}
                spellCheck={false}
                value={code}
                onChange={(e) => edit({ ...draft, [key]: e.target.value })}
              />
            ) : (
              <CodeBlock code={code} tab={tab} />
            )}
          </div>
        </section>
      </div>
      <p>
        Edits stay on this page and are included in downloads. External assets
        are blocked in previews. Use sample input only.
      </p>
    </>
  );
}
export default function UIDetailPage() {
  const { id } = useParams(),
    [ui, set] = useState(),
    [related, list] = useState([]);
  useEffect(() => {
    let active = true;
    detail(id)
      .then((i) => {
        if (!active) return;
        set(i);
        document.title = i.title + " | DivDrops";
        for (const el of document.querySelectorAll(
          'meta[name=description],meta[property^="og:"],meta[name^="twitter:"]',
        )) {
          const name = el.name || el.getAttribute("property");
          if (name.endsWith("title")) el.content = document.title;
          if (name.endsWith("description"))
            el.content =
              "Preview and download " + i.title + ". " + i.description;
          if (name.endsWith("url"))
            el.content = "https://divdrops.vercel.app/ui/" + id;
        }
        document.querySelector("link[rel=canonical]").href =
          "https://divdrops.vercel.app/ui/" + id;
        getAllUIs()
          .then((r) =>
            list(
              r.data
                .map(describe)
                .filter((x) => x._id !== id)
                .sort(
                  (a, b) =>
                    Number(b.category === i.category) -
                    Number(a.category === i.category),
                )
                .slice(0, 3),
            ),
          )
          .catch(() => {});
      })
      .catch((e) => {
        if (active) set(e.response?.status === 404 ? false : null);
      });
    return () => {
      active = false;
    };
  }, [id]);
  return (
    <main className="wrap detail">
      <Link to="/">← Back to Gallery</Link>
      {ui ? (
        <Playground ui={ui} />
      ) : ui === null ? (
        <button className="btn" onClick={() => location.reload()}>
          Unavailable · Retry
        </button>
      ) : (
        <p role="status">
          {ui === false ? "Component not found" : "Loading component…"}
        </p>
      )}
      {!!related.length && (
        <>
          <h2>Related components</h2>
          <div className="gridList">
            {related.map((i) => (
              <UICard ui={i} key={i._id} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
