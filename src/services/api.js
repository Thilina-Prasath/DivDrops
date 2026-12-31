import axios from "axios";
import catalog from "../catalog.json";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  timeout: 45000,
});
api.interceptors.request.use((config) => {
  if (config.url.startsWith("/admin/") && config.url != "/admin/login")
    config.headers.Authorization =
      "Bearer " + sessionStorage.getItem("adminToken");
  return config;
});
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && location.pathname === "/admin") {
      sessionStorage.removeItem("adminToken");
      location.assign("/admin/login");
    }
    return Promise.reject(error);
  },
);
export const loginAdmin = (data) => api.post("/admin/login", data);
export const createUI = (data) => api.post("/admin/add", data);
export const deleteUI = (id) => api.delete("/admin/delete/" + id);
export const getAllUIs = () => api.get("/ui/all");
export const categories = [
  "Buttons",
  "Loaders",
  "Forms",
  "Cards",
  "Toggles",
  "Animations",
  "Interactive Effects",
];
export function describe(i) {
  const index = [
    /button/i,
    /load/i,
    /login|form/i,
    /card|checkout/i,
    /toggle/i,
    /wallet/i,
    /cursor|snake/i,
  ].findIndex((r) => r.test(i.title));
  const category = i.category || categories[index] || "Animations";
  const tags = ["HTML", "CSS", ...(catalog[i._id] === false ? [] : ["JS"])];
  return {
    ...i,
    category,
    tags,
    description:
      i.description ||
      "Interactive " +
        category.toLowerCase() +
        " with reusable " +
        tags.join(", ") +
        " source code.",
  };
}
const pending = new Map();
export function detail(id) {
  if (!/^[a-f0-9]{24}$/i.test(id))
    return Promise.reject({ response: { status: 404 } });
  if (!pending.has(id)) {
    const key = "view:" + id;
    let track = false;
    try {
      track = !sessionStorage.getItem(key);
    } catch {
      /* storage disabled */
    }
    pending.set(
      id,
      api
        .get("/ui/" + id, { params: { track } })
        .then(({ data }) => {
          if (track)
            try {
              sessionStorage.setItem(key, "1");
            } catch {
              /* storage disabled */
            }
          return describe(data);
        })
        .finally(() => pending.delete(id)),
    );
  }
  return pending.get(id);
}
