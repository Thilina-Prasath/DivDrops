import { lazy, Suspense, useLayoutEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import HomePage from "./pages/Homepage";
const Detail = lazy(() => import("./pages/UIDetailPage")),
  Admin = lazy(() => import("./pages/AdminPage")),
  Login = lazy(() => import("./pages/Adminlogin"));
const title = document.title,
  meta = [...document.querySelectorAll("meta[content]")].map((el) => [
    el,
    el.content,
  ]);
function hasSession() {
  try {
    return Boolean(sessionStorage.getItem("adminToken"));
  } catch {
    return false;
  }
}
function Site() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    document.title = title;
    meta.forEach(([el, value]) => (el.content = value));
    document.querySelector("link[rel=canonical]").href =
      "https://divdrops.vercel.app/";
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return (
    <>
      <Navbar />
      <Suspense fallback={<p role="status">Loading…</p>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/ui/:id" element={<Detail key={pathname} />} />
          <Route path="/admin/login" element={<Login />} />
          <Route
            path="/admin"
            element={
              hasSession() ? <Admin /> : <Navigate to="/admin/login" replace />
            }
          />
          <Route
            path="*"
            element={
              <main className="wrap">
                <h1>Page not found</h1>
                <Link to="/">Back to Gallery</Link>
              </main>
            }
          />
        </Routes>
      </Suspense>
      <footer>
        <div className="wrap bar">
          <div>
            © {new Date().getFullYear()} DivDrops
            <p>Free UI components for the web.</p>
          </div>
          <Link to="/#components">Components</Link>
          <a href="https://www.tiktok.com/@divdrops">TikTok ↗</a>
        </div>
        <p className="wrap">
          Views are counted once per tab session per component. Check source
          notices before reuse.
        </p>
      </footer>
      <Toaster />
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Site />
    </BrowserRouter>
  );
}
