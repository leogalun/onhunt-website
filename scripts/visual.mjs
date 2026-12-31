import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
for (const [name, path, width, height] of [
  ["home", "", 1440, 1000],
  ["mobile", "sl/", 390, 844],
  ["pricing", "pricing/", 1280, 900],
  ["product", "de/lebenslauf-erstellen/", 1366, 900],
  ["blog", "blog/", 1200, 850],
  ["integrations", "integrations/", 1200, 850],
]) {
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: "reduce",
  });
  await p.goto("http://127.0.0.1:4321/" + path);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "preview/" + name + ".png" });
  await p.close();
}
await browser.close();
