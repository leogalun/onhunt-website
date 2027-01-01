import http from "node:http";
import fs from "node:fs";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
const files = fs.readdirSync("dist", { recursive: true });
const server = http.createServer((req, res) => {
  let path = new URL(req.url, "http://localhost").pathname.slice(1);
  if (!path || path.endsWith("/")) path += "index.html";
  if (!files.includes(path)) {
    res.statusCode = 404;
    path = (path.match(/^(de|sl|hr|bs|sr)\//)?.[0] || "") + "404/index.html";
  }
  const ext = path.split(".").at(-1);
  res.setHeader(
    "content-type",
    {
      html: "text/html;charset=utf-8",
      js: "application/javascript",
      css: "text/css",
      svg: "image/svg+xml",
      woff2: "font/woff2",
    }[ext] || "image/" + ext,
  );
  res.end(fs.readFileSync("dist/" + path));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = "http://127.0.0.1:" + server.address().port;
const b = await chromium.launch({ channel: "chrome" });
const errors = [];
let renders = 0,
  scans = 0;
try {
  const routes = files
    .filter((f) => f.endsWith("index.html"))
    .map((f) => "/" + f.slice(0, -10));
  for (const width of [390, 768, 1440, 1920]) {
    const context = await b.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (r.url().startsWith("http") && !r.url().startsWith(origin))
        errors.push(r.url());
    });
    for (const url of routes) {
      const home = /^\/(?:[a-z]{2}\/)?$/.test(url);
      if (!home && width !== 390 && !(width === 1440 && url.startsWith("/de/")))
        continue;
      await p.goto(origin + url);
      await p.evaluate(() => document.fonts.ready);
      renders++;
      if (!home) {
        const intact = await p.locator("h1").evaluate((h) => {
          if (getComputedStyle(h).hyphens !== "none") return false;
          const range = document.createRange();
          for (const word of h.textContent.matchAll(/\S+/gu)) {
            range.setStart(h.firstChild, word.index);
            range.setEnd(h.firstChild, word.index + word[0].length);
            if (range.getClientRects().length > 1) return false;
          }
          return h.scrollWidth <= h.clientWidth;
        });
        if (!intact) errors.push([width, url, "split or overflowing heading"]);
      }
      if (width === 390 && (await p.locator(".steps").count())) {
        assert.equal(await p.locator(".steps details").count(), 5);
        for (const n of [1, 2, 3, 4, 0]) {
          const section = p.locator(".steps details").nth(n);
          const title = section.locator("summary");
          await title.click();
          assert.equal(await p.locator(".steps details[open]").count(), 1);
          await section.locator("img").evaluate((img) => img.decode());
          assert(await section.locator("p").isVisible());
          const expand = section.locator(".browser");
          await expand.click();
          const dialog = p.locator(".journey dialog");
          assert(await dialog.isVisible());
          await dialog.locator("img").evaluate((img) => img.decode());
          assert.equal(
            await dialog.locator("img").getAttribute("alt"),
            await expand.locator("img").getAttribute("alt"),
          );
          if (n % 2) await p.keyboard.press("Escape");
          else await dialog.locator("button").click();
          assert(!(await dialog.isVisible()));
          assert(await expand.evaluate((el) => el === document.activeElement));
          if ((await title.boundingBox()).y < -1)
            errors.push([url, n, "step scrolled out of view"]);
        }
        await p.goto(origin + url);
      }
      if (width === 390 && (await p.locator(".split .journey").count())) {
        const shot = p.locator(".split .browser");
        await shot.click();
        const dialog = p.locator(".journey dialog");
        assert(await dialog.isVisible());
        await dialog.locator("img").evaluate((img) => img.decode());
        await p.keyboard.press("Escape");
        assert(await shot.evaluate((el) => el === document.activeElement));
      }
      if (await p.locator(".packs").count()) {
        assert.deepEqual(
          await p
            .locator(".packs data")
            .evaluateAll((nodes) => nodes.map((el) => el.value)),
          ["2.99", "7.99", "14.99"],
        );
        const button = p.locator('a[href="https://app.onhunt.app/ai-credits"]');
        const icon = button.locator("svg.external-icon");
        const a = await button.boundingBox(),
          i = await icon.boundingBox();
        assert(Math.abs(a.y + a.height / 2 - i.y - i.height / 2) < 1, url);
      }
      if (url.includes("mcp")) {
        const links = await p.locator(".links").innerText();
        assert(links.includes("Claude") && links.includes("ChatGPT"), url);
      }
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        errors.push([width, url, "overflow"]);
      if (home) {
        assert.match(await p.locator(".journey-intro").innerText(), /David/);
        assert.match(
          await p.locator(".steps details[open] figcaption").innerText(),
          /David Novak/,
        );
        await p.keyboard.press("Tab");
        assert(
          await p
            .locator(".skip")
            .evaluate((e) => e === document.activeElement),
        );
        assert.equal(
          await p
            .locator(".plane")
            .evaluate((e) => getComputedStyle(e).animationName),
          "none",
        );
        if (width === 390) {
          await p.locator(".mobile summary").click();
          assert(await p.locator(".mobile a").first().isVisible());
          await p.keyboard.press("Escape");
          assert(
            await p
              .locator(".mobile summary")
              .evaluate((e) => e === document.activeElement),
          );
        }
        await p.locator(".lang summary").focus();
        await p.keyboard.press("Enter");
        assert.equal(await p.locator(".lang a:visible").count(), 6);
        await p.keyboard.press("Escape");
        assert.equal(
          (await p
            .locator('a[href="https://app.onhunt.app/auth/register"]')
            .count()) > 0,
          true,
        );
        assert(
          await p
            .locator(".frame img")
            .evaluate((img) => img.complete && img.naturalWidth > 0),
        );
      }
      if (
        (width === 390 &&
          (home ||
            [
              "/guided-profile-setup/",
              "/pricing/",
              "/blog/",
              "/privacy-policy/",
              "/404/",
              "/features/",
              "/blog/organize-job-search/",
              "/integrations/",
              "/support/",
              "/contact/",
              "/resources/",
              "/cv-builder/",
            ].includes(url))) ||
        (home && width === 1440)
      ) {
        const result = await new AxeBuilder({ page: p })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        scans++;
        for (const v of result.violations)
          errors.push([width, url, v.id, v.nodes[0].target]);
      }
    }
    await context.close();
  }
  for (const width of [320, 390, 1440]) {
    const page = await b.newPage({
      viewport: { width, height: 830 },
      reducedMotion: "no-preference",
    });
    await page.goto(origin + "/sl/");
    const layers = page.locator(".alps [data-drift]");
    assert.equal(await page.locator("footer .legal a").count(), 4);
    const scroll = async (y) =>
      page.evaluate(async (top) => {
        window.scrollTo({ top, behavior: "instant" });
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
      }, y);
    const flightSample = () =>
      page.evaluate(() => {
        const style = (selector) =>
          getComputedStyle(document.querySelector(selector));
        return {
          travel: parseFloat(style(".flight").offsetDistance),
          dashes: document
            .querySelector(".trail")
            .getAttribute("stroke-dasharray")
            .split(" ")
            .map(Number),
          planeX: document.querySelector(".plane").getBoundingClientRect().left,
          birdX: document.querySelector(".flock").getCTM().e,
          wing: style(".left-wing").transform,
          cloud: document.querySelector(".sun-cloud").getCTM().e,
        };
      });
    const early = await flightSample();
    assert.equal(early.dashes.length, 8);
    await scroll(55);
    const late = await flightSample();
    assert(
      early.travel < late.travel && early.dashes.length < late.dashes.length,
    );
    assert.deepEqual(late.dashes.slice(0, 6), early.dashes.slice(0, 6));
    assert.equal(late.planeX, early.planeX);
    assert.equal(late.birdX, early.birdX);
    assert.notEqual(early.wing, late.wing);
    assert.notEqual(early.cloud, late.cloud);
    await page.waitForTimeout(160);
    assert.deepEqual(await flightSample(), late);
    await scroll(0);
    assert.deepEqual(await flightSample(), early);
    await scroll(200);
    const separation = await layers.evaluateAll((nodes) => {
      const offset = (node) => node.getCTM().f;
      return offset(nodes[0]) - offset(nodes.at(-2));
    });
    assert(separation > (width <= 390 ? 45 : 50), `Hero depth at ${width}px`);
    await scroll(340);
    const positions = await layers.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("transform")),
    );
    assert(positions.every(Boolean) && new Set(positions).size === 13);
    const finished = await flightSample();
    assert.equal(finished.planeX, early.planeX);
    assert.equal(finished.birdX, early.birdX);
    assert.deepEqual(
      finished.dashes.slice(0, late.dashes.length - 2),
      late.dashes.slice(0, -2),
    );
    assert.equal(finished.dashes.at(-1), 372);
    await scroll(680);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await scroll(0);
    assert.equal(await page.locator("[data-drift][transform]").count(), 0);
    await scroll(320);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(
      () => !document.querySelector("[data-drift][transform]"),
    );
    assert.equal(
      await page
        .locator(".hero")
        .evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    await scroll(540);
    assert.equal(await page.locator("[data-drift][transform]").count(), 0);
    await page.goto(origin + "/sl/spremljanje-prijav/");
    assert(await page.locator('.crumbs [aria-current="page"]').isVisible());
    assert.equal(
      await page.locator(".crumbs svg:visible").count(),
      width < 768 ? 0 : 2,
    );
    if (width >= 768)
      assert(
        await page
          .locator(".legal")
          .evaluate(
            (el) =>
              Math.abs(
                el.getBoundingClientRect().right -
                  el.lastElementChild.getBoundingClientRect().right,
              ) < 1,
          ),
      );
    await page.close();
  }
  const p = await b.newPage({ javaScriptEnabled: false });
  await p.goto(origin + "/pricing/");
  await p.locator(".lang summary").click();
  await p.locator("a[lang=sl]").click();
  assert.equal(p.url(), origin + "/sl/cenik/");
  assert.equal(await p.locator("tbody tr").count(), 12);
  for (const l of ["en", "sl", "de", "hr", "sr", "bs"]) {
    const r = await p.goto(origin + "/" + l + "/absent/");
    assert.equal(r.status(), 404);
    assert.equal(
      await p.locator("html").getAttribute("lang"),
      l === "sr" ? "sr-Latn" : l,
    );
  }
  console.log({ renders, scans, errors: errors.slice(0, 20) });
  assert.equal(errors.length, 0);
} finally {
  await b.close();
  server.close();
}
