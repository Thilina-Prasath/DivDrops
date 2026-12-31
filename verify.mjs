import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
import { preview } from "vite";
import { unzipSync, strFromU8 } from "fflate";
import { files } from "./src/source.js";
const data = JSON.parse(fs.readFileSync("node_modules/catalog.json"));
const server = await preview({ preview: { host: "127.0.0.1" } });
const browser = await chromium.launch({
  channel: "chrome",
  chromiumSandbox: true,
});
try {
  const p = await browser.newPage({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  const base = server.resolvedUrls.local[0];
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.href.startsWith(base)) return r.continue();
    const id = u.pathname.split("/").pop();
    if (u.pathname.startsWith("/ui/"))
      return r.fulfill({
        json: id === "all" ? data : data.find((x) => x._id === id),
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    return r.abort();
  });
  async function widths() {
    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      if (await p.locator("iframe").count())
        await p.waitForFunction(
          () => {
            const frame = document.querySelector("iframe");
            return (
              Math.abs(
                frame.getBoundingClientRect().width -
                  frame.parentElement.clientWidth,
              ) < 2
            );
          },
          null,
          { timeout: 3000 },
        );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + width,
      );
    }
  }
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(base);
  await p.locator(".card").first().waitFor();
  assert.equal(await p.locator(".card").count(), 11);
  const sitemap = await (await p.request.get(base + "sitemap.xml")).text();
  const robots = await (await p.request.get(base + "robots.txt")).text();
  assert(robots.includes("Sitemap: https://divdrops.vercel.app/sitemap.xml"));
  const urls = await p.evaluate(
    (xml) =>
      [
        ...new DOMParser()
          .parseFromString(xml, "application/xml")
          .querySelectorAll("loc"),
      ].map((e) => e.textContent),
    sitemap,
  );
  assert.deepEqual(
    urls.sort(),
    [
      "https://divdrops.vercel.app/",
      ...data.map((i) => "https://divdrops.vercel.app/ui/" + i._id),
    ].sort(),
  );
  assert(await p.locator("meta[name=description]").getAttribute("content"));
  assert(
    await p.evaluate(() =>
      Array.from(document.links).every(
        (a) =>
          a.origin !== location.origin ||
          !a.hash ||
          document.getElementById(a.hash.slice(1)),
      ),
    ),
  );
  await widths();
  await p.locator("input").fill("nothing123");
  await p.getByText(/No matches/).waitFor();
  await click("Clear search");
  await click("Buttons");
  assert.equal(await p.locator(".card").count(), 2);
  await click("All");
  await p.locator("select").selectOption("Most Viewed");
  assert.match(await p.locator("h3").first().innerText(), /Checkout/);
  for (const i of data) {
    await p.goto(base + "ui/" + i._id);
    await p.locator("iframe").waitFor();
    await p.waitForTimeout(350);
    assert((await p.title()).includes(i.title));
    assert.equal(
      await p.locator("link[rel=canonical]").getAttribute("href"),
      "https://divdrops.vercel.app/ui/" + i._id,
    );
    const f = p.frames()[1];
    assert(await f.evaluate(() => !!document.body.children.length));
    assert(
      await f.evaluate(() => {
        try {
          return !parent.document;
        } catch {
          return true;
        }
      }),
    );
    assert.equal(await p.getByText(/Script error/).count(), 0);
    await widths();
    for (const [n, k] of [
      ["HTML", "htmlCode"],
      ["CSS", "cssCode"],
      ["JavaScript", "jsCode"],
    ]) {
      await p.getByRole("tab", { name: n, exact: true }).click();
      await click("Copy");
      assert.equal(
        (await p.evaluate(() => navigator.clipboard.readText())).replaceAll(
          "\r",
          "",
        ),
        i[k].replaceAll("\r", ""),
      );
    }
    const event = p.waitForEvent("download");
    await click("Download ZIP");
    const zip = unzipSync(fs.readFileSync(await (await event).path()));
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(zip).map(([k, v]) => [k, strFromU8(v)]),
      ),
      files(i),
    );
    const standalone = await browser.newPage();
    const errors = [];
    standalone.on("pageerror", (e) => errors.push(e.message));
    await standalone.route("**/*", (r) => {
      const name = new URL(r.request().url()).pathname.slice(1);
      if (!Object.hasOwn(zip, name)) return r.abort();
      return r.fulfill({
        body: Buffer.from(zip[name]),
        contentType: {
          "index.html": "text/html",
          "script.js": "application/javascript",
          "style.css": "text/css",
        }[name],
        headers: {
          "Content-Security-Policy":
            "sandbox allow-scripts; default-src 'none'; script-src http://localhost 'unsafe-inline'; style-src http://localhost 'unsafe-inline'; img-src data:",
        },
      });
    });
    await standalone.goto("http://localhost/index.html");
    assert(
      await standalone.evaluate(
        () =>
          !!document.body.children.length && document.styleSheets.length > 0,
      ),
    );
    assert.deepEqual(errors, []);
    await standalone.close();
    console.log(i.title, "OK");
  }
  await click("Fullscreen");
  await p.waitForFunction(() => !!document.fullscreenElement);
  await click("Fullscreen");
  await p.waitForFunction(() => !document.fullscreenElement);
  await p.getByRole("tab", { name: "JavaScript" }).focus();
  await p.keyboard.press("ArrowRight");
  assert.equal(
    await p
      .getByRole("tab", { name: "HTML", exact: true })
      .getAttribute("aria-selected"),
    "true",
  );
  await p.getByRole("tab", { name: "JavaScript" }).click();
  await click("Share link");
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), p.url());
  await click("Edit");
  await p.locator("textarea").fill('document.body.textContent="edited!"');
  await click("Run");
  await p.frameLocator("iframe").getByText("edited!").waitFor();
  await click("Reset");
  await p.getByText("Back to Gallery", { exact: false }).click();
  await p.locator(".card").first().waitFor();
  await p.goto(base + "ui/invalid");
  await p.getByText("Component not found").waitFor();
  await p.setViewportSize({ width: 320, height: 740 });
  await click("Menu");
  await p.keyboard.press("Escape");
  assert.equal(
    await p.getByRole("button", { name: "Menu" }).getAttribute("aria-expanded"),
    "false",
  );
  await p.route("**/ui/all", (r) =>
    r.fulfill({ status: 503, headers: { "Access-Control-Allow-Origin": "*" } }),
  );
  await p.goto(base);
  await p.getByText(/Gallery unavailable/).waitFor();
  console.log("PASS");
} finally {
  await browser.close();
  server.httpServer.close();
}
