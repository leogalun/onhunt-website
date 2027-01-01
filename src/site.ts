import en from "./locales/en.json";
import de from "./locales/de.json";
import sl from "./locales/sl.json";
import hr from "./locales/hr.json";
import sr from "./locales/sr.json";
import bs from "./locales/bs.json";
export const catalog = { en, de, sl, hr, sr, bs };
export type Lang = keyof typeof catalog;
export const languages = Object.keys(catalog) as Lang[];
export const ids = [
  "home",
  "features",
  "onboarding",
  "tracker",
  "profile",
  "cv",
  "letter",
  "assess",
  "generate",
  "tailor",
  "reminders",
  "integrations",
  "mcp",
  "claude",
  "chatgpt",
  "pricing",
  "about",
  "contact",
  "support",
  "blog",
  "resources",
  "privacy",
  "terms",
  "cookies",
  "payments",
  "processors",
  "deletion",
  "accessibility",
  "missing",
] as const;
export type Id = (typeof ids)[number];
export const code = (l: Lang) => (l === "sr" ? "sr-Latn" : l);
export const origin = "https://onhunt.app";
export const app = "https://app.onhunt.app";
export const integrations = {
  claude: "https://claude.ai/directory/onhunt",
  mcp: "https://mcp.onhunt.app/mcp",
  chatgpt: null as string | null,
};
export const nav = [
  "features",
  "integrations",
  "pricing",
  "resources",
] as const;
export const tools = ids.slice(2, ids.indexOf("integrations")),
  legal = ids.slice(ids.indexOf("privacy"), -1);
export const groups = {
  features: tools,
  integrations: ["mcp", "claude", "chatgpt"],
  resources: ["blog", "support", "deletion", "accessibility"],
  about: ["contact", "pricing", "payments", "processors"],
} satisfies Partial<Record<Id, readonly Id[]>>;
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("ß", "ss")
    .replaceAll("đ", "dj")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
export const prefix = (l: Lang) => (l === "en" ? "/" : "/" + l + "/");
export function path(l: Lang, id: Id, article?: string) {
  const part =
    id === "home" ? "" : id === "missing" ? "404/" : slug(catalog[l][id]) + "/";
  return prefix(l) + part + (article ? article + "/" : "");
}
export const questions = (l: Lang) =>
  (
    [
      "onboarding",
      "pricing",
      "integrations",
      "cv",
      "support",
      "reminders",
    ] as const
  ).map((id, i) => ({
    name: catalog[l].questions.split(";")[i],
    text:
      id === "onboarding"
        ? catalog[l].manualAnswer
        : id === "support"
          ? catalog[l].supportText.split("~")[0]
          : catalog[l][`${id}Text`].replaceAll("~", " "),
    id,
  }));
export const shots = {
  tracker: "applications",
  profile: "profile",
  cv: "resumes",
  letter: "cover-letters",
} as const;
