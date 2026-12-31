import fs from "node:fs";
import assert from "node:assert/strict";
import { packages, costs } from "../src/pricing.ts";
const dir = process.argv[2] + "/supabase/migrations/";
const sql = fs
  .readdirSync(dir)
  .filter((x) => x.endsWith(".sql"))
  .sort()
  .map((f) => fs.readFileSync(dir + f, "utf8"))
  .join("\n");
for (const [id, n] of [
  ...Object.entries(costs),
  ...packages.map((p) => [p.name, p.credits]),
]) {
  const matches = [...sql.matchAll(new RegExp("'" + id + "',\\s*(\\d+)", "g"))];
  assert.equal(Number(matches.at(-1)?.[1]), n, id);
}
assert(
  !/update public.ai_actions set credits/i.test(sql),
  "Review price updates manually",
);
console.log(
  "Seed values match. Verify authenticated production catalog separately.",
);
