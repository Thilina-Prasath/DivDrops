import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { preview } from "vite";
import { chromium } from "playwright-core";
const tools = createRequire(
  new URL("./node_modules/release-tools/package.json", import.meta.url),
);
const { default: lighthouse } = await import(
  pathToFileURL(tools.resolve("lighthouse"))
);
const { launch } = await import(
  pathToFileURL(tools.resolve("chrome-launcher"))
);
const records = JSON.parse(fs.readFileSync("node_modules/catalog.json"));
const phase = process.argv[2];
assert(["before", "after"].includes(phase));
fs.mkdirSync("evidence", { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 5179, strictPort: true },
  plugins: [
    {
      name: "fixture",
      configurePreviewServer(s) {
        s.middlewares.use("/ui-api", (req, res) => {
          const id = req.url.split("?")[0].split("/").pop();
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify(
              id === "all"
                ? records.map(({ _id, title, views, createdAt }) => ({
                    _id,
                    title,
                    views,
                    createdAt,
                  }))
                : records.find((i) => i._id === id),
            ),
          );
        });
      },
    },
  ],
});
const url = "http://127.0.0.1:5179/";
const chrome = await launch({
  chromeFlags: ["--headless", "--disable-background-networking"],
});
try {
  const browser = await chromium.connectOverCDP(
    "http://127.0.0.1:" + chrome.port,
  );
  const p = await browser.newPage();
  await p.goto(url);
  await p.locator(".card").first().waitFor({ timeout: 8000 });
  assert.equal(await p.locator(".card").count(), 11);
  for (const width of [1440, 375]) {
    await p.setViewportSize({ width, height: 900 });
    await p.goto(url);
    await p.locator(".card").first().waitFor();
    await p.evaluate(async () => {
      for (const img of document.images) img.loading = "eager";
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await p.screenshot({
      path: "evidence/" + phase + "-" + width + ".png",
      fullPage: true,
    });
    await p.locator(".card").nth(1).click();
    await p.locator("iframe").waitFor();
    await p.waitForTimeout(700);
    if (phase === "after")
      assert(
        await p
          .locator("iframe")
          .evaluate(
            (el) =>
              Math.abs(
                el.getBoundingClientRect().width - el.parentElement.clientWidth,
              ) < 2,
          ),
      );

    await p.screenshot({
      path: "evidence/" + phase + "-detail-" + width + ".png",
      fullPage: true,
    });
  }
  await p.close();
  const { lhr } = await lighthouse(url, {
    port: chrome.port,
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
    logLevel: "error",
    blockedUrlPatterns: ["https://*"],
  });
  const report = {
    version: lhr.lighthouseVersion,
    time: lhr.fetchTime,
    scores: Object.fromEntries(
      Object.entries(lhr.categories).map(([k, v]) => [
        k,
        Math.round(v.score * 100),
      ]),
    ),
    metrics: lhr.audits.metrics.details.items[0],
    findings: Object.values(lhr.audits)
      .filter((a) => a.score !== null && a.score < 0.9)
      .map((a) => a.id),
  };
  console.log(report.scores, report.findings);
  fs.writeFileSync(
    "evidence/" + phase + ".json",
    JSON.stringify(report, null, 2),
  );
} finally {
  await chrome.kill();
  server.httpServer.close();
}
