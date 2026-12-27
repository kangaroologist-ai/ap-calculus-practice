// Draws the PNG icons of the Home Screen from public/favicon.svg. Run it after a change of the mark: node --import tsx scripts/make-icons.ts
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const mark = readFileSync("public/favicon.svg", "utf8");
// iPhone and Android cut the corners themselves, so these icons fill the square. "maskable" may lose a fifth at every side.
const square = mark.replace(/ rx="\d+"/, "");
const small = square.replace("scale(0.86)", "scale(0.66)");
const ICONS = [
  { file: "apple-touch-icon.png", size: 180, svg: square },
  { file: "icon-192.png", size: 192, svg: mark },
  { file: "icon-512.png", size: 512, svg: mark },
  { file: "icon-maskable-512.png", size: 512, svg: small },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, svg } of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await page.screenshot({ path: `public/${file}`, omitBackground: true });
}
await browser.close();
