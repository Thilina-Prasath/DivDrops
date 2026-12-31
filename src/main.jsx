import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

try {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminemail");
} catch {
  /* Storage disabled */
}
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import "./App.css";
