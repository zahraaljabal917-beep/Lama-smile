// render many stills from one bundle:  node stills.mjs <comp> <outdir> <scale> f1 f2 ...
import { bundle } from "@remotion/bundler"; import { renderStill, selectComposition } from "@remotion/renderer"; import path from "node:path";
const [comp, out, scale, ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("shorts/uways/index.ts") });
const BE = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable: BE, chromiumOptions: { gl: "angle" } });
for (const f of frames) { const t0 = Date.now(); await renderStill({ composition, serveUrl, frame: +f, output: `${out}/f${String(f).padStart(4, "0")}.png`, scale: +scale, browserExecutable: BE, chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 180000 }); console.log(f, Date.now() - t0, "ms"); }
