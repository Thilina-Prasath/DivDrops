import fs from "node:fs";
import { chromium } from "playwright-core";
import { preview, files } from "./src/source.js";
import { loadEnv } from "vite";
const base = loadEnv("production", ".").VITE_API_URL + "/ui/";
const get = async (id) => (await fetch(base + id)).json();
const items = process.argv.includes("--cached")
  ? JSON.parse(fs.readFileSync("node_modules/catalog.json"))
  : await Promise.all((await get("all")).map((x) => get(x._id)));
fs.writeFileSync("node_modules/catalog.json", JSON.stringify(items));
const browser = await chromium.launch({
  channel: "chrome",
  chromiumSandbox: true,
});
const page = await browser.newPage({ viewport: { width: 880, height: 550 } });
await page.route("**/*", (r) => r.abort());
await page.route("http://localhost/", (r) =>
  r.fulfill({ body: "<html></html>", contentType: "text/html" }),
);
await page.goto("http://localhost/");
await page.setContent(
  '<style>*{margin:0;border:0;background:#151624}</style><script>onmessage=e=>console.log(e.data)</script><iframe width="880" height="550" sandbox="allow-scripts"></iframe>',
);
page.on("console", (m) => {
  if (m.type() === "log") console.log(m.text());
});
fs.mkdirSync("public/previews", { recursive: true });
for (const i of items) {
  if (!/^[a-f0-9]{24}$/.test(i._id)) throw Error("Invalid id");
  console.log(i.title);
  await page.locator("iframe").evaluate((el, v) => (el.srcdoc = v), preview(i));
  await page.waitForTimeout(600);
  await page.mouse.move(230, 200);
  await page.mouse.move(550, 320, { steps: 12 });
  await page.screenshot({
    path: "public/previews/" + i._id + ".jpg",
    quality: 84,
  });
}
await browser.close();
fs.writeFileSync(
  "src/catalog.json",
  JSON.stringify(
    Object.fromEntries(
      items.map((i) => [i._id, Object.keys(files(i)).includes("script.js")]),
    ),
    null,
    2,
  ),
);
fs.writeFileSync(
  "public/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    ["", ...items.map((i) => "ui/" + i._id)]
      .map((p) => "<url><loc>https://divdrops.vercel.app/" + p + "</loc></url>")
      .join("\n") +
    "</urlset>",
);
