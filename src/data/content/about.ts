import type { About } from "../schema";

/** About section: opening lede, current-work blocks, and off-hours interests. */
export const about = {
  lede: "I'm Swagat Khot. I build full-stack apps and AI workflows. Founder of AdviseAssist, an add-in that gets academic advisors through email faster, and researcher on human–AI teaming at ARCS Lab. Incoming Process Automation Intern at Pilot.",
  ledeEmphasis: "Founder of AdviseAssist",
  blocks: [
    {
      label: "Building",
      lead: "AdviseAssist",
      text: "Office.js + FastAPI, Graph API for the inbox, PII scrubbed before the model.",
    },
    {
      label: "Research",
      lead: "ARCS Lab",
      text: "AI teammates in the ARMA 3 simulator, and how people work with them.",
    },
    {
      label: "Learning",
      lead: "CodePath AI 201",
      text: "Enrolled now.",
    },
  ],
  interestsLabel: "Off hours",
  interests: ["Soccer", "Cricket", "Working out"],
} satisfies About;
