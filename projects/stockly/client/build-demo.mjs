import { build } from "vite";
import * as esbuild from "esbuild";
import { readdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

process.env.VITE_STOCKLY_DEMO = "true";
const outDir = path.resolve("../../stockly-demo");

await build();

await esbuild.build({
  absWorkingDir: process.cwd(),
  entryPoints: ["src/main.jsx"],
  bundle: true,
  format: "iife",
  outfile: path.join(outDir, "app.js"),
  loader: { ".css": "empty" },
  jsx: "automatic",
  minify: true,
  define: {
    "process.env.NODE_ENV": '"production"'
  }
});

const assetsDir = path.join(outDir, "assets");
const assets = await readdir(assetsDir);
const cssName = assets.find((name) => name.endsWith(".css"));
if (!cssName) throw new Error("Built CSS file was not found.");
const css = await readFile(path.join(assetsDir, cssName));
await writeFile(path.join(outDir, "stockly.css"), css);
await rm(assetsDir, { recursive: true, force: true });

await writeFile(
  path.join(outDir, "index.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Stockly | Inventory & Billing</title>
    <link rel="stylesheet" href="./stockly.css" />
  </head>
  <body>
    <div id="root"></div>
    <script>window.STOCKLY_DEMO = true;</script>
    <script src="./app.js"></script>
  </body>
</html>
`
);

console.log("Stockly demo written to", outDir);
