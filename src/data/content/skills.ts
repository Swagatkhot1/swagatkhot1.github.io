import type { Skills } from "../schema";

export const skills = {
  languages: ["Python", "JavaScript", "C++", "MATLAB"],
  frameworks: ["FastAPI", "Office.js", "LangChain", "spaCy", "OpenCV", "Tkinter"],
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
