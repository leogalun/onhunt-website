import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
await p.goto("http://127.0.0.1:4321/");
await p.evaluate(() => {
  window.samples = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries())
      if (entry.interactionId) window.samples.push(entry.duration);
  }).observe({ type: "event", durationThreshold: 16, buffered: true });
});
for (const el of [
  ".lang summary",
  ".lang summary",
  ".mobile summary",
  ".mobile summary",
  ".demo summary",
  ".faq summary",
]) {
  await p.locator(el).first().click();
  await p.waitForTimeout(300);
}
console.log(
  "Lab event timings >=16 ms",
  await p.evaluate(() => window.samples),
);
await b.close();
