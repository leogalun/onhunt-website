import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { demo } from "./demo.mjs";
const origin = "https://app.onhunt.app";
fs.mkdirSync(".cache", { recursive: true });
function asset(path) {
  if (
    !/^\/(onboarding|applications|resumes|profile|cover-letters|_expo\/static\/js\/web\/[\w.\[\]-]+\.js|assets\/[\w@./%-]+)$/.test(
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
const setupShots = ["setup", "personal", "experience", "skills", "review"];
const browser = await chromium.launch({ channel: "chrome" });
for (const locale of [
  "en-GB",
  "sl-SI",
  "de-DE",
  "hr-HR",
  "sr-Latn-RS",
  "bs-BA",
]) {
  const { snapshot, profile, work } = demo(locale);
  for (const name of process.argv.length > 2
    ? process.argv.slice(2)
    : [
        ...setupShots,
        "offer",
        "applications",
        "profile",
        "resumes",
        "cover-letters",
        "mobile",
      ]) {
    const step = setupShots.indexOf(name) + 1;
    const setup = {
      state: "in_progress",
      step,
      revision: 1,
      draft: { profile, warnings: [] },
      importKey: null,
      importResult: null,
    };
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
      email: snapshot.personal.email,
      user_metadata: { full_name: snapshot.personal.name },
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
            read_onhunt_workspace:
              name === "offer"
                ? {
                    ...snapshot,
                    applications: snapshot.applications.map((a, i) =>
                      i === 0
                        ? {
                            ...a,
                            status: "offer",
                            updatedAt: new Date().toISOString(),
                          }
                        : a,
                    ),
                  }
                : snapshot,
            start_onhunt_onboarding: setup,
            "ai-gateway": { configured: true, cost: 0 },
            read_onhunt_onboarding: step ? setup : { state: "completed" },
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
    await page.goto(
      origin +
        "/" +
        (step
          ? "onboarding"
          : mobile || name === "offer"
            ? "applications"
            : name),
    );
    await page.waitForTimeout(1200);
    if (name === "resumes" || name === "cover-letters") {
      const l = locale.slice(0, 2);
      const edit = { en: "Edit", de: "Bearbeiten" }[l] ?? "Uredi";
      const letterHeading = {
        en: "Cover letter text",
        sl: "Besedilo spremnega pisma",
        de: "Anschreibentext",
        hr: "Tekst motivacijskog pisma",
        sr: "Tekst propratnog pisma",
        bs: "Tekst propratnog pisma",
      }[l];
      await page
        .getByText(edit, { exact: true })
        .last()
        .click({ timeout: 6000 });
      if (name === "resumes") {
        await page
          .getByText(work, { exact: true })
          .first()
          .click({ timeout: 6000 });
      } else {
        await page
          .getByText(letterHeading, { exact: true })
          .first()
          .evaluate((el) => el.scrollIntoView({ block: "start" }), undefined, {
            timeout: 6000,
          });
      }
      await page.waitForTimeout(650);
      await page.evaluate(() => document.fonts.ready);
      const expected =
        name === "resumes"
          ? profile.experience[0].description
          : snapshot.documents[1].letterData.fields.body.split("\n")[0];
      if (!(await page.locator("body").innerText()).includes(expected))
        throw Error("Missing checkout example in " + locale + " " + name);
    }
    if (step) {
      // Expo renders setup inside a scrolling viewport. Expand it to include the final action.
      const overflow = await page.evaluate(() =>
        Math.max(
          ...Array.from(
            document.querySelectorAll("*"),
            (el) => el.scrollHeight - el.clientHeight,
          ),
        ),
      );
      if (overflow > 0) {
        await page.setViewportSize({
          width: 1380,
          height: 840 + overflow + 24,
        });
        await page.waitForTimeout(300);
      }
    }
    const body = await page.locator("body").innerText();
    console.log(locale, name, body.slice(0, 120));
    if (
      (step && !(await page.getByRole("progressbar").count())) ||
      (!body.includes("Lunora") && ["applications", "offer"].includes(name))
    )
      throw Error(body.slice(0, 450));
    await sharp(await page.screenshot())
      .resize(mobile ? 585 : 1800)
      .webp({ quality: 90 })
      .toFile("public/shots/" + locale.slice(0, 2) + "-" + name + ".webp");
    await page.close();
  }
}
await browser.close();
