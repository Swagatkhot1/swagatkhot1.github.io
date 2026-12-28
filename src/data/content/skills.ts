import type { Skills } from "../schema";

export const skills = {
  languages: ["Python", "JavaScript", "TypeScript", "C++", "MATLAB"],
  frameworks: ["FastAPI", "Next.js", "React", "Office.js", "LangChain", "spaCy", "OpenCV", "Tkinter"],
  tools: [
    "Microsoft Graph API",
    "MSAL/OAuth",
    "REST APIs",
    "Qdrant",
    "Git/GitHub",
    "UNIX/Linux terminal",
    "Zapier",
  ],
} satisfies Skills;
