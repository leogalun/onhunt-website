import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { snapshot } from "./demo.mjs";
const origin = "https://app.onhunt.app";
fs.mkdirSync(".cache", { recursive: true });
function asset(path) {
  if (
    !/^\/(applications|resumes|profile|cover-letters|_expo\/static\/js\/web\/[\w.\[\]-]+\.js|assets\/[\w@./%-]+)$/.test(
      path,
    ) ||
    path.includes("..")
  )
    return null;
  const file = ".cache/" + encodeURIComponent(path);
  if (!fs.existsSync(file))
    execFileSync("curl", [
      "-fsS",
      "--max-time",
      "20",
      origin + path,
      "-o",
      file,
    ]);
  return fs.readFileSync(file);
}
const browser = await chromium.launch({ channel: "chrome" });
for (const locale of [
  "en-GB",
  "sl-SI",
  "de-DE",
  "hr-HR",
  "sr-Latn-RS",
  "bs-BA",
]) {
  for (const name of [
    "applications",
    "profile",
    "resumes",
    "cover-letters",
    "mobile",
  ]) {
    const mobile = name === "mobile";
    const page = await browser.newPage({
      locale,
      viewport: mobile
        ? { width: 390, height: 736 }
        : { width: 1380, height: 840 },
      deviceScaleFactor: 1.5,
      serviceWorkers: "block",
    });
    const user = {
      id: crypto.randomUUID(),
      email: "lea@example.com",
      user_metadata: { full_name: "Lea Novak" },
      app_metadata: {},
      aud: "authenticated",
      email_confirmed_at: new Date().toISOString(),
    };
    await page.addInitScript(
      ({ user, locale }) => {
        localStorage.setItem("onhunt-interface-language", locale);
        localStorage.setItem(
          "sb-abcdefghijklmnopqrst-auth-token",
          JSON.stringify({
            user,
            access_token: "synthetic",
            refresh_token: "fixture",
            expires_at: 2000000000,
            token_type: "bearer",
          }),
        );
      },
      { user, locale },
    );
    page.on("pageerror", (e) => console.log(e.message.slice(0, 100)));
    await page.route("**/*", async (r) => {
      const { origin: host, pathname: p } = new URL(r.request().url());
      try {
        if (host === origin) {
          const buf = asset(p);
          if (!buf) {
            console.log("missing", p);
            return r.abort();
          }
          const js = p.endsWith(".js");
          return r.fulfill({
            body: js
              ? buf
                  .toString()
                  .replaceAll(
                    /https:\/\/[a-z0-9]{20}\.supabase\.co/g,
                    "https://abcdefghijklmnopqrst.supabase.co",
                  )
              : buf,
            contentType: js
              ? "application/javascript"
              : p.startsWith("/assets/")
                ? p.endsWith(".svg")
                  ? "image/svg+xml"
                  : "font/ttf"
                : "text/html",
          });
        }
        const key = p.split("/").pop();

        const json =
          {
            apply_onhunt_changes: "saved",
            user,
            read_onhunt_workspace: snapshot,
            read_onhunt_onboarding: { state: "completed" },
            account_language_preferences: {
              interface_language: locale,
              document_language: locale,
            },
          }[key] ?? [];
        return r.fulfill({
          body: JSON.stringify(json),
          contentType: "application/json",
          headers: {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Allow-Methods": "*",
          },
        });
      } catch {
        await r.abort();
      }
    });
    await page.goto(origin + "/" + (mobile ? "applications" : name));
    await page.waitForTimeout(1200);
    const body = await page.locator("body").innerText();
    console.log(locale, name, body.slice(0, 120));
    if (!body.includes("Lunora") && name === "applications")
      throw Error(body.slice(0, 450));
    await sharp(await page.screenshot())
      .resize(mobile ? 585 : 1800)
      .webp({ quality: 90 })
      .toFile("public/shots/" + locale.slice(0, 2) + "-" + name + ".webp");
    await page.close();
  }
}
await browser.close();
