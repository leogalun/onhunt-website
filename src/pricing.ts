export const costs = {
  improve_bullet: 1,
  suggest_profile_text: 1,
  improve_letter: 1,
  cv_profile_extraction: 3,
  generate_cover_letter: 3,
  tailor_letter: 3,
  translate_letter: 3,
  analyze_letter: 3,
  analyze_resume: 3,
  tailor_resume: 5,
  analyze_letter_advanced: 8,
  analyze_resume_advanced: 8,
} as const;
export const packages: {
  name: string;
  credits: number;
  quote: null | { currency: string; minor: number };
}[] = [
  { name: "Starter", credits: 30, quote: null },
  { name: "Active", credits: 100, quote: null },
  { name: "Power", credits: 250, quote: null },
];
