import type { Experience } from "../schema";

/**
 * Jobs, internships and research appointments. Incoming roles first, then
 * résumé order: the founder role leads even though the lab appointment starts
 * later.
 */
export const experience = [
  {
    org: "Pilot",
    role: "Process Automation Intern",
    end: "Incoming",
    bullets: [],
  },
  {
    org: "Vol Intern",
    role: "Innovation and Technology",
    end: "Incoming",
    bullets: [],
  },
  {
    org: "AdviseAssist",
    role: "Founder — Haslam Summer Studio, UT Knoxville",
    logo: "/logos/ut-tennessee-t.png",
    logoAlt: "University of Tennessee logo",
    url: "https://haslam.utk.edu/news/uts-entrepreneurship-center-announces-2026-summer-studio-cohort/",
    start: "June 2026",
    end: "Present",
    bullets: [
      "Built an Outlook add-in prototype in Office.js and Python/FastAPI that sorts an academic advisor's incoming email, pulls up the policy behind each question, and drafts a reply for them to edit.",
      "Connected it to advisors' inboxes through the Microsoft Graph API using MSAL/OAuth, with a retrieval pipeline (RAG) that finds the policy passages a draft should be based on.",
      "Wrote a scrubber — regex plus spaCy named-entity recognition — that strips student personal information out of an email before any of it reaches the language model.",
      "Interviewed 8+ advisors across 3+ universities and shaped the task pane around how they already work; all of them committed to adopting the prototype, and a UTK fall pilot is now in process.",
    ],
    metrics: [{ value: "8+", label: "advisors interviewed" }],
  },
  {
    org: "ARCS Lab",
    role: "Undergraduate Research Assistant",
    location: "Advisor: Dr. Beau Schelble",
    logo: "/logos/ut-tennessee-t.png",
    logoAlt: "University of Tennessee logo",
    start: "September 2026",
    end: "Present",
    bullets: [
      "Joining a project that develops an AI teammate agent inside the ARMA 3 military simulator, to study how shared world models affect the way people and AI collaborate.",
      "Building Python tooling that automates the lab's experiment and data-processing workflows.",
    ],
  },
  {
    org: "Department of ISE",
    role: "Undergraduate Research Assistant",
    location: "Advisor: Dr. Anahita Khojandi",
    logo: "/logos/ut-tennessee-t.png",
    logoAlt: "University of Tennessee logo",
    start: "February 2026",
    end: "July 2026",
    bullets: [
      "The team's neural forging surrogate had no ground-truth simulator to check it against, so I proposed measuring its uncertainty with a deep ensemble instead. The team adopted the approach.",
      "Trained a 3-model ensemble and used how far the models disagreed as the reliability signal: it grew 3.7× over a 73-strike trajectory, which became an uncertainty penalty in the reinforcement-learning reward.",
      "Caught a mismatch between the action space in the training script and the one in the deployed model, before it cost the team repeated 12-hour training runs.",
    ],
    metrics: [
      { value: "3.7×", label: "reliability decay quantified" },
      { value: "3", label: "model surrogate ensemble" },
    ],
  },
  {
    org: "West Tennessee Consulting",
    role: "Intern",
    location: "Memphis, TN",
    logo: "/logos/west-tn-consulting.png",
    logoAlt: "West Tennessee Consulting logo",
    url: "https://www.westtn.consulting/en",
    start: "May 2025",
    end: "July 2025",
    bullets: [
      "Automated the invoice run in Zapier — QuickBooks to a Slack approval to a generated PDF — which cut manual data entry by 20%.",
      "Helped build DocChat, a serverless question-and-answer system running on AWS Lambda.",
    ],
    metrics: [{ value: "20%", label: "less manual data entry" }],
  },
] satisfies Experience[];
