import { useEffect, useState } from "react";
import { Search, ArrowDown, X } from "lucide-react";
import UICard from "../components/UICard";
import { categories, describe, getAllUIs } from "../services/api";
export default function Homepage() {
  const [data, set] = useState(),
    [q, search] = useState(""),
    [cat, choose] = useState("All"),
    [sort, order] = useState("Latest"),
    [limit, more] = useState(12);
  useEffect(() => {
    getAllUIs()
      .then((r) => set(r.data.map(describe)))
      .catch(() => set(null));
  }, []);
  const list = (data || []).filter(
    (i) =>
      (cat === "All" || cat === i.category) &&
      [
        i.title,
        i.category,
        i.description,
        ...i.tags,
        i.tags.includes("JS") ? "JavaScript" : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const latest = (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt);
  list.sort(
    {
      Latest: latest,
      Oldest: (a, b) => latest(b, a),
      "Most Viewed": (a, b) => b.views - a.views,
      Alphabetical: (a, b) => a.title.localeCompare(b.title),
      Featured: (a, b) =>
        Number(/wallet|pencil|dispatch/i.test(b.title)) -
        Number(/wallet|pencil|dispatch/i.test(a.title)),
    }[sort],
  );
  return (
    <main className="wrap">
      <section className="hero">
        <h1>
          Build beautiful interfaces, <em>faster.</em>
        </h1>
        <p>
          Explore free UI components and animations. Try them live, then take
          the code.
        </p>
        <div className="actions">
          <div className="btn search">
            <Search size={19} />
            <input
              aria-label="Search components"
              placeholder="Search components, tags…"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {q && (
              <button aria-label="Clear search" onClick={() => search("")}>
                <X />
              </button>
            )}
          </div>
          <a className="btn primary" href="#components">
            Browse components <ArrowDown size={16} />
          </a>
        </div>
      </section>
      <section id="components">
        <div className="row">
          <h2>
            Components <strong role="status">{data && list.length}</strong>
          </h2>
          <select
            className="btn"
            aria-label="Sort components"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            {[
              "Latest",
              "Featured",
              "Most Viewed",
              "Oldest",
              "Alphabetical",
            ].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
        <div className="actions" id="categories">
          {["All", ...categories].map((c) => (
            <button
              className="btn"
              key={c}
              aria-pressed={cat === c}
              onClick={() => choose(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {data === undefined ? (
          <div role="status" className="panel pad min-h-96">
            Loading components…
          </div>
        ) : data === null ? (
          <button className="btn" onClick={() => location.reload()}>
            Gallery unavailable · Retry
          </button>
        ) : !list.length ? (
          <button
            className="btn"
            onClick={() => {
              search("");
              choose("All");
            }}
          >
            No matches · Clear filters
          </button>
        ) : (
          <div className="gridList">
            {list.slice(0, limit).map((i, index) => (
              <UICard priority={index === 0} key={i._id} ui={i} />
            ))}
          </div>
        )}
        {list.length > limit && (
          <button className="btn" onClick={() => more(limit + 12)}>
            Show more
          </button>
        )}
      </section>
    </main>
  );
}
