import { Link } from "react-router-dom";
import { Eye, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import catalog from "../catalog.json";
export default function UICard({ ui, priority }) {
  const [failed, set] = useState(false);
  return (
    <Link className="panel card" to={"/ui/" + ui._id}>
      <div className="thumb">
        {!failed && Object.hasOwn(catalog, ui._id) ? (
          <img
            width="880"
            height="550"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            src={"/previews/" + ui._id + ".jpg"}
            alt={ui.title + " preview"}
            onError={() => set(true)}
          />
        ) : (
          "Open for live preview"
        )}
      </div>
      <div className="pad">
        <div className="row">
          <strong>{ui.category}</strong>
          <span>
            <Eye size={15} /> {ui.views ?? "—"}
          </span>
        </div>
        <h3>{ui.title}</h3>
        <div className="row">
          <span>
            {ui.tags.map((t) => (
              <small key={t}>{t}</small>
            ))}
          </span>
          View code <ArrowUpRight size={16} />
        </div>
      </div>
    </Link>
  );
}
