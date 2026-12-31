import { chromium } from "playwright";
import sharp from "sharp";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const l of ["en", "de", "sl", "hr", "sr", "bs"]) {
  await p.goto("http://127.0.0.1:4321/" + (l === "en" ? "" : l + "/"));
  await p.addStyleTag({
    content:
      ".bar>*:not(.brand),.hero .frame,.hero .actions,main>.wrap,.end,footer{display:none}.brand{margin:auto}.sky{height:548px}.alps{height:340px}.intro{padding-top:40px}.intro p{max-width:530px}.plane{top:3%}",
  });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "public/social/" + l + ".png" });
  const src = "public/shots/" + l + "-applications.webp";
  await sharp(src)
    .resize(960)
    .avif({ quality: 72 })
    .toFile(src.replace("webp", "avif"));
}
await b.close();
