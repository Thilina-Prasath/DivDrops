import { Link, useLocation } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useState, useRef } from "react";
export default function Navbar() {
  const [open, set] = useState(false),
    toggle = useRef();
  const { pathname, hash } = useLocation();
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          set(false);
          toggle.current.focus();
        }
      }}
    >
      <div className="wrap bar">
        <Link className="logo" to="/" onClick={() => set(false)}>
          <img width="42" height="42" src="/mark.png" alt="" />
          DivDrops
        </Link>
        <button
          ref={toggle}
          className="btn mobile"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? "open" : ""} onClick={() => set(false)}>
          {["Explore", "Components", "Categories"].map((n, i) => {
            const h = ["", "#components", "#categories"][i];
            return (
              <Link
                key={n}
                aria-current={
                  (pathname === "/" ? hash === h : i === 1) ? "page" : undefined
                }
                to={"/" + h}
              >
                {n}
              </Link>
            );
          })}
          <a href="https://www.tiktok.com/@divdrops">
            TikTok <ArrowUpRight size={16} />
          </a>
        </nav>
      </div>
    </header>
  );
}
