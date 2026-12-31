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
// EUR amounts from the owner’s credit catalog screenshot, in cents.
export const packages = [
  { name: "Starter", label: "starter", credits: 30, cents: 299 },
  { name: "Active", label: "active", credits: 100, cents: 799 },
  { name: "Power", label: "power", credits: 250, cents: 1499 },
] as const;
