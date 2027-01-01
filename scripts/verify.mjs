import fs from "node:fs";
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
const root = "https://onhunt.app";
const files = fs.readdirSync("dist", { recursive: true });
const pages = new Map(),
  langs = ["en", "sl", "hr", "sr", "bs", "de"];
const read = (f) => fs.readFileSync(f, "utf8");
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const write = (f, x) => fs.writeFileSync("dist/" + f, x);
const xml = '<?xml version="1.0" encoding="UTF-8"?>';
const ns = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const reference = Object.keys(JSON.parse(read("src/locales/en.json"))).sort();
for (const l of langs) {
  const data = JSON.parse(read("src/locales/" + l + ".json"));
  assert.deepEqual(Object.keys(data).sort(), reference);
  assert(Object.values(data).every((v) => v.trim().length));
  assert.equal(data.actions.split(";").length, 12);
  assert(
    read(`dist/examples/${l}-cv.txt`).includes(data.revision),
    `CV example differs from ${l} revision`,
  );
}
for (const f of files.filter((x) => x.endsWith("index.html"))) {
  const url = "/" + f.slice(0, -10),
    html = read("dist/" + f),
    document = new JSDOM(html).window.document,
    $ = (selector) => document.querySelectorAll(selector);
  assert(!/admin@onhunt|sb_secret_|sk_live_|undefined/i.test(html), url);
  const lang = $("html")[0].getAttribute("lang"),
    l = lang.split("-")[0],
    title = $("title")[0].textContent,
    description = $("meta[name=description]")[0].getAttribute("content");
  assert(
    langs.includes(l) && title && description && $("h1").length === 1,
    url,
  );
  const missing = url.endsWith("/404/");
  if (missing)
    assert.equal($("meta[name=robots]")[0].getAttribute("content"), "noindex");
  else {
    assert.equal($("link[rel=canonical]")[0].getAttribute("href"), root + url);
    assert.equal(
      $('link[hreflang="' + lang + '"]')[0].getAttribute("href"),
      root + url,
    );
    assert.equal($("link[hreflang=x-default]").length, 1);
    assert(
      fs.existsSync(
        "dist" +
          new URL($('meta[property="og:image"]')[0].getAttribute("content"))
            .pathname,
      ),
    );
    const graph = JSON.parse(
      $('script[type="application/ld+json"]')[0].textContent,
    )["@graph"];
    assert(
      graph.some((g) => g["@type"] === "WebPage" || g["@type"] === "FAQPage"),
    );
  }
  assert(
    !$("img:not([alt]),img:not([width]),img:not([height]),script[src^=http]")
      .length,
    url,
  );
  pages.set(url, {
    url,
    $,
    l,
    title,
    description,
    missing,
    article: $("article").length === 1,
  });
}
let links = 0;
for (const { url, $, article, missing } of pages.values()) {
  assert.deepEqual(
    Array.from($("footer .social-links a[aria-label]"), (a) => a.href),
    [
      "https://www.instagram.com/onhuntapp/",
      "https://www.linkedin.com/company/onhunt",
      "https://www.facebook.com/onhuntapp",
    ],
    url,
  );
  for (const node of $(
    "a[href],link[href],img[src],script[src],source[srcset]",
  )) {
    const ref =
      node.getAttribute("href") ||
      node.getAttribute("src") ||
      node.getAttribute("srcset");
    const u = new URL(ref, root + url);
    if (u.origin !== root) continue;
    links++;
    const other = pages.get(u.pathname);
    if (
      node.getAttribute("hreflang") &&
      node.getAttribute("hreflang") !== "x-default"
    )
      assert(
        other?.$('link[hreflang][href="' + root + url + '"]').length,
        "reciprocity " + url + " " + ref,
      );
    if (u.hash)
      assert(
        other?.$('[id="' + decodeURIComponent(u.hash.slice(1)) + '"]').length,
        url + " " + ref,
      );
    assert(
      other ||
        u.pathname.endsWith("/feed.xml") ||
        files.includes(u.pathname.slice(1)),
      url + " " + ref,
    );
  }
  if (!article && !missing) assert.equal($("link[hreflang]").length, 7, url);
}
const all = [...pages.values()].filter((p) => !p.missing);
assert.equal(
  all.filter((p) => p.article).length,
  fs
    .readdirSync("src/articles", { recursive: true })
    .filter((x) => x.endsWith(".md")).length,
);
for (const l of langs) {
  const entries = all.filter((p) => p.l === l),
    base = l === "en" ? "" : l + "/";
  assert.equal(entries.filter((p) => !p.article).length, 28);
  for (const key of ["title", "description"])
    assert.equal(
      new Set(entries.map((p) => p[key])).size,
      entries.length,
      l + " " + key,
    );
  const posts = entries.filter((p) => p.article);
  assert(posts.length >= 2);
  write(
    base + "feed.xml",
    xml +
      '<rss version="2.0"><channel><title>OnHunt · ' +
      l +
      "</title><link>" +
      root +
      "/" +
      base +
      "blog/</link><description>" +
      esc(entries.find((p) => p.url === "/" + base + "blog/").description) +
      "</description>" +
      posts
        .sort(
          (a, b) =>
            Date.parse(b.$("time")[0].getAttribute("datetime")) -
            Date.parse(a.$("time")[0].getAttribute("datetime")),
        )
        .map(
          ({ title, url, description, $ }) =>
            "<item><title>" +
            esc(title) +
            "</title><link>" +
            root +
            url +
            "</link><guid>" +
            root +
            url +
            "</guid><description>" +
            esc(description) +
            "</description><pubDate>" +
            new Date($("time")[0].getAttribute("datetime")).toUTCString() +
            "</pubDate></item>",
        )
        .join("") +
      "</channel></rss>",
  );
  write(
    "sitemap-" + l + ".xml",
    xml +
      "<urlset " +
      ns +
      ">" +
      entries
        .map((p) => "<url><loc>" + root + p.url + "</loc></url>")
        .join("") +
      "</urlset>",
  );
}
write(
  "sitemap.xml",
  xml +
    "<sitemapindex " +
    ns +
    ">" +
    langs
      .map(
        (l) =>
          "<sitemap><loc>" + root + "/sitemap-" + l + ".xml</loc></sitemap>",
      )
      .join("") +
    "</sitemapindex>",
);
assert(read("dist/robots.txt").includes("Sitemap: " + root + "/sitemap.xml"));
for (const [, p] of read("dist/llms.txt").matchAll(
  /https:\/\/onhunt\.app(\/[^)]+)/g,
))
  assert(pages.has(p) || p === "/sitemap.xml", p);
write("revision.txt", (process.env.GITHUB_SHA || "local") + "\n");
console.log(
  pages.size +
    " pages, " +
    links +
    " internal references, " +
    all.length +
    " indexable URLs",
);
if (process.argv.includes("--report"))
  fs.writeFileSync(
    "docs/SITEMAP.md",
    "# Localized URL and intent inventory\n\n" +
      langs
        .map(
          (l) =>
            "## " +
            l +
            "\n\n" +
            all
              .filter((p) => p.l === l)
              .map(
                (p) =>
                  "- [" +
                  p.title.split(" | ")[0] +
                  "](" +
                  root +
                  p.url +
                  ") — " +
                  p.description,
              )
              .join("\n"),
        )
        .join("\n\n") +
      "\n",
  );
