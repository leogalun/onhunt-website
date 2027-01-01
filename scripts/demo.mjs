import fs from "node:fs";
export function demo(language) {
  const l = language.slice(0, 2);
  const example = (kind) =>
    fs
      .readFileSync("public/examples/" + l + "-" + kind + ".txt", "utf8")
      .trim();
  const cv = example("cv").split("\n");
  const letter = example("letter").split("\n\n");
  const headline = cv[2].split(" · ")[1],
    revision = cv[6];
  const [summary, work, education, skills, subject] = {
    sl: [
      "Oblikujem spletne trgovine, v katerih kupci enostavno oddajo naročilo.",
      "Delovne izkušnje",
      "Izobrazba",
      "Znanja",
      "Prijava na delovno mesto oblikovalca digitalnih izdelkov",
    ],
    en: [
      "I design online stores that make it easy to place an order.",
      "Work experience",
      "Education",
      "Skills",
      "Application for the Product Designer role",
    ],
    de: [
      "Ich gestalte Onlineshops, in denen Kunden einfach bestellen können.",
      "Berufserfahrung",
      "Ausbildung",
      "Kenntnisse",
      "Bewerbung als Produktdesigner",
    ],
    hr: [
      "Dizajniram internetske trgovine u kojima kupci lako naručuju proizvode.",
      "Radno iskustvo",
      "Obrazovanje",
      "Vještine",
      "Prijava za radno mjesto dizajnera digitalnih proizvoda",
    ],
    bs: [
      "Dizajniram online prodavnice u kojima kupci lako naručuju proizvode.",
      "Radno iskustvo",
      "Obrazovanje",
      "Vještine",
      "Prijava za poziciju dizajnera digitalnih proizvoda",
    ],
    sr: [
      "Dizajniram internet prodavnice u kojima kupci lako naručuju proizvode.",
      "Radno iskustvo",
      "Obrazovanje",
      "Veštine",
      "Prijava za poziciju dizajnera digitalnih proizvoda",
    ],
  }[l];
  const date = (d) => new Date(Date.now() + d * 86400000).toISOString();
  const personal = {
    name: "David Novak",
    email: "david@example.com",
    phone: "",
    headline,
    location: "Ljubljana",
    website: "https://example.com",
    summary,
  };
  const applications =
    "Lunora Kivelo Formfeld Sondria Veluno Trivo Alventa Moovo Orielia Sonavo Pektra Mintlane Vilota Fennor Vistaro Lumaform Nuvanti Veloji"
      .split(" ")
      .map((company, i) => ({
        company,
        id: crypto.randomUUID(),
        role: [
          "Product Designer",
          "UX Designer",
          "Design Lead",
          "UI Designer",
          "Senior Product Designer",
        ][i % 5],
        location: [
          "Vienna",
          "Ljubljana",
          "Berlin",
          "Zagreb",
          "Graz",
          "Munich",
          "Maribor",
        ][i % 7],
        status: [
          "wishlist",
          "applied",
          "interview",
          "offer",
          "wishlist",
          "applied",
          "interview",
          "applied",
          "accepted",
          "rejected",
          "withdrawn",
        ][i % 11],
        description: "Simplify checkout for our online store.",
        notes: "",
        createdAt: date(-i - 5),
        updatedAt: date(-i),
        applicationDeadline: date(i + 2).slice(0, 10),
        history: [],
      }));
  const entries = Object.entries({
    experience: {
      title: headline,
      company: "Railvio",
      period: "2023 – 2026",
      description: revision,
    },
    education: {
      degree: "BA Design",
      school: "Example Academy",
      period: "2019 – 2022",
      description: "",
    },
    skills: { name: "Figma", detail: "" },
    languages: { name: "Deutsch", level: "B2" },
  }).map(([section, details]) => ({
    section,
    details,
    id: crypto.randomUUID(),
    position: 0,
  }));

  const profile = {
    personal,
    projects: [],
    certifications: [],
    skills: [],
    education: [],
    languages: [],
    experience: [],
  };
  for (const { section, details, id } of entries)
    profile[section].push({ id, ...details });
  const blocks = [
    "personal",
    "experience",
    "skills",
    "education",
    "languages",
    "projects",
    "certifications",
    "summary",
  ].map((kind) => ({ id: kind, kind, hidden: kind === "summary" }));
  // Render the same Lunora application and files that visitors can download.
  const { id, company, role, description } = applications[0];
  const documents = ["resume", "cover-letter"].map((kind) => {
    const doc = {
      id: crypto.randomUUID(),
      kind,
      language,
      applicationId: id,
      title: company + " · " + role,
      updatedAt: date(-2),
    };
    if (kind === "resume")
      return {
        ...doc,
        content: cv.slice(2).join("\n"),
        resumeData: {
          version: 1,
          name: personal.name,
          headline,
          contacts: [{ value: personal.location }, { value: personal.email }],
          builder: {
            profile,
            blocks,
            base: false,
            revision: crypto.randomUUID(),
            context: { description, jobId: id },
          },
          sections: [
            {
              blockId: "experience",
              kind: 1,
              heading: work,
              entries: [
                {
                  title: headline,
                  subtitle: "Railvio",
                  period: "2023 – 2026",
                  lines: [revision],
                },
              ],
            },
            {
              blockId: "skills",
              kind: 3,
              heading: skills,
              entries: [{ lines: ["Figma"] }],
            },
            {
              blockId: "education",
              kind: 2,
              heading: education,
              entries: [
                {
                  title: "BA Design",
                  subtitle: "Example Academy",
                  period: "2019 – 2022",
                  lines: [],
                },
              ],
            },
          ],
        },
      };
    const body = letter.slice(3, 5).join("\n\n");
    const [closing, signature] = letter[5].split("\n");
    return {
      ...doc,
      content: letter.slice(2).join("\n\n"),
      letterData: {
        version: 1,
        revision: crypto.randomUUID(),
        context: { role, company, description, jobId: id },
        fields: {
          name: personal.name,
          email: personal.email,
          phone: "",
          location: personal.location,
          website: "",
          company,
          recipient: "",
          address: "",
          date: "",
          subject,
          greeting: letter[2],
          body,
          closing,
          signature,
        },
      },
    };
  });
  return {
    work,
    profile,
    snapshot: { personal, entries, applications, documents, revision: 1 },
  };
}
