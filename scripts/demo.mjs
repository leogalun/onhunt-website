const date = (d) => new Date(Date.now() + d * 86400000).toISOString();
const personal = {
  name: "Lea Novak",
  email: "lea@example.com",
  phone: "",
  headline: "Product Designer",
  location: "Ljubljana",
  website: "https://example.com",
  summary:
    "Product designer specialising in accessible interfaces for rail and urban mobility.",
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
      description: "Design a mobile ticketing service.",
      notes: "",
      createdAt: date(-i - 5),
      updatedAt: date(-i),
      applicationDeadline: date(i + 2).slice(0, 10),
      history: [],
    }));
const entries = Object.entries({
  experience: {
    title: "Product Designer",
    company: "Railvio",
    period: "2023 – 2026",
    description: "Tested ticket checkout with eight commuters.",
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
const documents = applications
  .slice(0, 4)
  .flatMap(({ id, company, role }) =>
    ["resume", "cover-letter"].map((kind) => ({
      id: crypto.randomUUID(),
      kind,
      applicationId: id,
      title: company + " · " + role,
      content:
        kind === "resume"
          ? personal.summary
          : "At Railvio I tested ticket checkout with eight commuters. I would bring the same approach to " +
            company +
            ".",
      updatedAt: date(-2),
    })),
  );
export const snapshot = {
  personal,
  entries,
  applications,
  documents,
  revision: 1,
};
export const assessments = documents.map((d) => ({
  document: d.id,
  feedback:
    d.kind === "resume"
      ? "Add the checkout study as evidence of user research."
      : "Describe which change followed the test.",
}));
