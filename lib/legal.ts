/** Who runs Prodscope and how to reach them. Shown on the privacy, terms and contact pages. */
export const LEGAL = {
  operator: "Firstbeam Labs",
  owner: "Ravi Kant Bhagat",
  city: "Bengaluru, Karnataka, India",
  /** Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel to show a direct email address as well as the form. */
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  updated: "4 December 2026",
  minAge: 18,
};

export const CONSENT_KEY = "prodscope.consent";
export const CONSENT_VERSION = "2026-12-04";
