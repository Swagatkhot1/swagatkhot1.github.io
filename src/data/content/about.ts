import type { About } from "../schema";

/** About section: opening lede, current-work blocks, and off-hours interests. */
export const about = {
  lede: "I'm Swagat. I automate the work that shouldn't need a person, and I build new things with software once it's out of the way.",
  ledeEmphasis: "automate",
  blocks: [
    {
      label: "Research",
      lead: "HAMMER",
      text: "a neural model that predicts how metal behaves during hot forging — and the uncertainty estimates that say when to trust it.",
    },
    {
      label: "Building",
      lead: "AdviseAssist",
      text: "an Outlook add-in that helps university academic advisors work through student email. In process for a fall pilot.",
    },
    {
      label: "Tooling",
      lead: "Claude and Cursor",
      text: "I keep current with what AI tooling can actually do, and work these into how I build day to day.",
    },
    {
      label: "Learning",
      lead: "CodePath AI 201",
      text: "enrolling now — I pick up a new skill whenever the next project needs one.",
    },
  ],
  interestsLabel: "Off hours",
  interests: [
    "Basketball",
    "Soccer",
    "Cricket",
    "Badminton",
    "Pickleball",
    "Table tennis",
    "Gym",
  ],
} satisfies About;
