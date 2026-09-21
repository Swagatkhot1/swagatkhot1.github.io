import type { Basics } from "../schema";

/** Name, title, contact, and social links — used in the sidebar, footer, and SEO. */
export const basics = {
  name: "Swagat Khot",
  title: "Computer Science Student",
  /** No longer shown in the sidebar; still the page's meta description. */
  tagline:
    "Sophomore in computer science at UT Knoxville. I build software that solves a real problem, and automate the rest.",
  email: "Skhot@vols.utk.edu",
  location: "Knoxville, TN",
  links: [
    { label: "GitHub", url: "https://github.com/WTCSwagat" },
    { label: "LinkedIn", url: "https://linkedin.com/in/swagat-khot" },
  ],
} satisfies Basics;
