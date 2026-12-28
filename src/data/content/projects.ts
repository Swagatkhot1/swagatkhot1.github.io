import type { Project } from "../schema";

/**
 * Project cards, in display order: software first, then hardware and the
 * Engineering Fundamentals builds. The first few show on load and the rest sit
 * behind the "View more" toggle (the cutoff is `VISIBLE_PROJECTS` in
 * HomePage.tsx). Set `featured: true` only when there is media worth a wide
 * card; otherwise the card takes one grid cell.
 */
export const projects = [
  {
    name: "LectureLoop",
    blurb: "Turns a lecture's slides into a study page of timestamped YouTube explanations, in the order the class covered them.",
    stack: ["Multimodal LLM", "YouTube captions"],
    highlights: [
      "Built for students who leave a lecture confused: upload the slides, get back the best YouTube explanation for each topic, in class order.",
      "A multimodal model reads the slides — including code in screenshots — finds matching videos, and reads their captions to pinpoint the exact minutes where each topic is taught, so you watch the five minutes that matter instead of a 40-minute video.",
    ],
  },
  {
    name: "Vol Eats",
    blurb: "A mobile-first web app that helps UT students hit their calorie and macro targets with what the dining halls are serving that day.",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    repo: "https://github.com/pgovindu08/vol-eats",
    highlights: [
      "2nd place in Software Development at VolHacks, November 2026, built with a team.",
      "Wrote the core logic: daily calorie and macro targets from the Mifflin-St Jeor equation, with a 500-calorie deficit to lose fat or a 300-calorie surplus to build muscle, plus the diet and allergen filters and budget math.",
      "Set up the app's architecture: the data types, a typed API client that every screen goes through, and an in-browser mock API, so the app could be built and demoed before the real routes existed.",
      "Designed and built the UI: onboarding, a Today screen with rings for what is left, a meal log with a week calendar, and a Food tab that sorts dining spots by walking distance.",
      "The live menus come from a teammate's scraper, which a GitHub Action reruns every two hours.",
    ],
    metrics: [{ value: "2nd", label: "VolHacks, Software Development" }],
  },
  {
    name: "Shot Tracker",
    blurb: "Follows a basketball through video and calls the shot before it reaches the rim.",
    stack: ["Python", "OpenCV", "Polynomial Regression"],
    highlights: [
      "Tracks the ball frame by frame with OpenCV, fits its arc with polynomial regression, and classifies the shot outcome from that curve.",
      "Predicts make or miss before the ball reaches the rim.",
    ],
  },
  {
    name: "Finance Tracker",
    blurb: "A local-first desktop tracker for debit and credit spending, with no account to sign into.",
    stack: ["Python", "Tkinter", "Matplotlib"],
    highlights: [
      "Persistent local storage for debit and credit transactions, with category-based spending breakdowns visualized in-app.",
      "1st place, Coding & Programming, FBLA state level.",
    ],
    metrics: [{ value: "1st", label: "FBLA state" }],
  },
  {
    name: "Chess Nonprofit Site Redesign",
    blurb: "A rebuilt site for a chess nonprofit, aimed at the parents and students who actually use it.",
    stack: ["UI/UX", "Information Architecture"],
    highlights: [
      "Restructured the navigation into a clearer hierarchy and rebuilt the visual system on a consistent palette and type scale.",
      "Made tournament information faster to find.",
      "2nd place, Website Design, FBLA state level.",
    ],
    metrics: [{ value: "2nd", label: "FBLA state" }],
  },
  {
    name: "Vol Wash",
    blurb: "A sensor that tells you which washers and dryers are actually free, in real time.",
    stack: ["ESP32", "C++", "SW-420 vibration sensor"],
    featured: true,
    highlights: [
      "An SW-420 vibration sensor tells whether a machine is running — 95% detection accuracy in bench testing — and an ESP32 streams that live status to a web page over Wi-Fi.",
      "Placed 4th out of 9 teams at Book to Build.",
    ],
    metrics: [
      { value: "95%", label: "detection accuracy" },
      { value: "4th / 9", label: "teams" },
    ],
    images: [
      {
        src: "/projects/vol-wash-cover.jpg",
        // The poster board is the subject, so the panel letterboxes rather
        // than cropping the sides off it.
        fit: "contain" as const,
        alt: "Vol Wash poster and live demo setup at the project showcase",
      },
    ],
  },
  {
    name: "Resume Tracker",
    blurb: "Zero-cost resume analysis: the same tool, moved off a paid API onto a local CLI.",
    stack: ["Python", "Claude CLI"],
    highlights: [
      "Reworked an open-source resume tracker to run on a local Claude CLI instead of a paid API, so it costs nothing per request.",
      "Added an AI assistant tab and wrote the layer that converts CLI output into the format the app expects.",
    ],
  },
  {
    name: "LED Clock Tower Circuit System (EF 152)",
    blurb: "An LED clock tower that shows the hour and ticks off the seconds in real time.",
    stack: ["Series/Parallel Circuits", "Kirchhoff's Laws"],
    highlights: [
      "Sized every component with series/parallel resistance analysis, then used Kirchhoff's laws to check the circuit behaved the way the math said it would.",
    ],
    images: [
      {
        src: "/projects/ef152-clock-face.jpg",
        alt: "Clock face with twelve LEDs set around the hour markings",
      },
    ],
    video: {
      src: "/projects/ef152-clock-tower.mp4",
      poster: "/projects/ef152-clock-tower-poster.jpg",
    },
  },
  {
    name: "Poker Chip Launcher (EF 151)",
    blurb: "A spring-powered poker chip launcher, built for Engineering Fundamentals.",
    stack: ["Hooke's Law", "Projectile Motion", "Energy Conservation"],
    highlights: [
      "Predicted where a chip would land from Hooke's law, energy conservation, and projectile motion, and used those numbers to tune the launcher for accuracy.",
    ],
    images: [
      {
        src: "/projects/ef151-launcher-front.jpg",
        alt: "Launcher seen head-on, with a green poker chip seated between two white PVC half-pipe rails on the plywood base and a blue spring clamp holding each side to the workbench",
      },
      {
        src: "/projects/ef151-launcher-top.jpg",
        alt: "Top-down view of the launcher showing the plywood base, the two PVC rails either side of the poker chip, the binder clip on the wooden spring arm, and the clamps at each end",
      },
    ],
  },
] satisfies Project[];
