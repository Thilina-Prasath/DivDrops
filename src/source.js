export function files({ htmlCode, cssCode, jsCode }, live = false) {
  const js = /^\s*\/\/\s*no js code\s*$/i.test(jsCode) ? "" : jsCode;
  let html = htmlCode.replace(
    /<link\b[^>]*\bhref=["'](?:\.\/)?style\.css["'][^>]*>|<script\b[^>]*\bsrc=["'](?:\.\/)?script\.js["'][^>]*>\s*<\/script>/gi,
    "",
  );
  function insert(tag, value) {
    const end = new RegExp("</" + tag + ">", "i");
    html = end.test(html)
      ? html.replace(end, (m) => value + m)
      : tag === "head"
        ? value + html
        : html + value;
  }
  if (cssCode)
    insert(
      "head",
      live
        ? "<style>" + cssCode.replace(/<\/style/gi, "<\\/style") + "</style>"
        : '<link rel="stylesheet" href="style.css">',
    );
  if (js)
    insert(
      "body",
      live
        ? "<script>" + js.replace(/<\/script/gi, "<\\/script") + "</script>"
        : '<script src="script.js"></script>',
    );
  const deps = [
    ...new Set((html + cssCode + js).match(/https?:\/\/[^"'\s)<>]+/g)),
  ];
  return {
    "index.html": html,
    ...(cssCode && { "style.css": cssCode }),
    ...(js && { "script.js": js }),
    "README.md":
      "Open index.html in a browser with all files in the same folder. Review scripts before running. Remote resources may require internet access.\n\nDetected URLs\n" +
      (deps.join("\n") || "None"),
  };
}
export function preview(ui) {
  const policy =
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'; object-src 'none'";
  return (
    '<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><script>addEventListener("error",()=>parent.postMessage("preview-error","*"));addEventListener("unhandledrejection",()=>parent.postMessage("preview-error","*"));addEventListener("DOMContentLoaded",()=>parent.postMessage("preview-ready","*"));addEventListener("click",e=>{if(e.target.closest?.("a"))e.preventDefault()},true)</script>' +
    files(
      {
        ...ui,
        htmlCode: ui.htmlCode.replace(/<link\b[^>]*https?:[^>]*>/gi, ""),
        cssCode: ui.cssCode?.replace(/@import\s+url\([^)]*\);?/gi, ""),
      },
      true,
    )["index.html"].replace(/<!doctype html>/i, "")
  );
}
export async function download(ui) {
  const { zipSync, strToU8 } = await import("fflate");
  const data = zipSync(
    Object.fromEntries(
      Object.entries(files(ui)).map(([k, v]) => [k, strToU8(v)]),
    ),
  );
  const a = document.createElement("a");
  a.download = ui.title.replace(/[^a-z0-9]+/gi, "-") + ".zip";
  a.href = URL.createObjectURL(new Blob([data], { type: "application/zip" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
