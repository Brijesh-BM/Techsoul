/**
 * Answers to the questions people ask most, grounded in the blueprint (C1–C3, C8, E.6–E.9).
 * Shared by the FAQ page and the landing page's preview. Plain strings so both can render them.
 */
export type FaqItem = { q: string; a: string[] };
export type FaqGroup = { id: string; title: string; items: FaqItem[] };

export const FAQ: FaqGroup[] = [
  {
    id: "basics",
    title: "The basics",
    items: [
      {
        q: "What is Techsoul?",
        a: [
          "A platform for hard technical problems: the ones a quick answer or an AI chat can’t fix because they need real data, real hardware, real systems or real judgment.",
          "Each problem becomes a workspace with acceptance criteria that define “solved”. Solvers submit complete solutions with evidence, and the person who posted the problem reviews them against those criteria.",
        ],
      },
      {
        q: "How is this different from Q&A sites, AI chat or hiring a freelancer?",
        a: [
          "Q&A sites are built for short questions with short answers. AI chat is instant, but it has never seen your system and can’t prove its answer works. Freelancing works, but you pay before you know whether the problem can be solved.",
          "Techsoul sits between them: a clear definition of done, several people able to attempt it, evidence attached to every claim, and a review against the criteria before anything is accepted.",
        ],
      },
      {
        q: "Which kinds of problems fit?",
        a: [
          "Software engineering and AI/ML are the launch focus. Data engineering, cloud and DevOps, security and networking, IoT and hardware, UI/UX and technical research are live as early access.",
          "Good problems are specific, reproducible and have a checkable outcome, for example “p99 latency under 5 s during the nightly batch”, not “make it faster”.",
        ],
      },
      {
        q: "Is it free?",
        a: ["Yes. Posting problems, solving them, reviewing and building a portfolio are all free."],
      },
    ],
  },
  {
    id: "solvers",
    title: "For solvers",
    items: [
      {
        q: "Do solvers get paid?",
        a: [
          "Not yet, and we say so up front. Today an accepted solution earns reputation, a tier, badges and a public, verifiable portfolio entry tied to a real problem and the criteria it met.",
          "Paid rewards are planned. When they arrive, money will be handled only by a regulated payment or escrow partner; Techsoul will never hold user money itself.",
        ],
      },
      {
        q: "What if my solution isn’t the one accepted?",
        a: [
          "Your work stays yours. Other solutions are marked “Not selected”, never “Rejected”, and the creator can give valuable ones an honorable mention, which also earns reputation.",
          "A creator may look at a non-accepted solution only to evaluate it. They get no rights to use it.",
        ],
      },
      {
        q: "How do I know a creator is worth my time?",
        a: [
          "Every problem shows the creator’s public track record: their acceptance rate, how fast they review, and how many problems they closed without accepting anything. Problems also state the estimated effort up front.",
          "If a creator goes quiet, reminders go out at day 3 and day 7, the problem is publicly marked “Awaiting creator response” at day 14 and becomes Stale at day 30.",
        ],
      },
      {
        q: "Can I use AI to help?",
        a: [
          "Yes, as long as you say so. Every solution declares its AI use: none, assisted or substantially generated. Technical solutions must include evidence such as test output, metrics or screenshots.",
        ],
      },
    ],
  },
  {
    id: "creators",
    title: "For people with problems",
    items: [
      {
        q: "Who owns the solution?",
        a: [
          "The solver, until their solution is accepted. On acceptance you receive the license the solver chose when submitting (MIT, CC BY 4.0, Apache-2.0 or a private, creator-only license). The grant is recorded with the acceptance and never changes later.",
        ],
      },
      {
        q: "Who can see my problem and the solutions?",
        a: [
          "Problems are public so the right people can find them. Resource files can be downloaded only by verified accounts.",
          "Solutions are sealed: only you and the solver see their contents. A solver may publish their solution after the problem is resolved, which is optional and off by default.",
        ],
      },
      {
        q: "What if nobody solves it?",
        a: [
          "Unsolved problems get a visibility boost in discovery. You can clarify the requirements at any time; everyone working on the problem is told what changed. You can also close a problem without accepting a solution, which shows in your track record.",
        ],
      },
      {
        q: "How do you keep quality high?",
        a: [
          "Every problem needs acceptance criteria and a “what have you already tried” section. A new member’s first problem is checked by a moderator before it goes public. New accounts have rate limits that relax as they earn trust.",
        ],
      },
    ],
  },
  {
    id: "safety",
    title: "Safety and privacy",
    items: [
      {
        q: "Do you run the code people upload?",
        a: [
          "Never. Uploaded files are stored, not executed. Files are checked by type and content against an allowlist, executables are blocked, and downloads use short-lived, authorized links.",
        ],
      },
      {
        q: "What happens to my personal data?",
        a: [
          "We collect only what the platform needs. You can export your data or delete your account at any time from Settings. On deletion your personal data is erased, and your contributions are anonymized so other people’s workspaces stay intact.",
        ],
      },
    ],
  },
  {
    id: "business",
    title: "The business",
    items: [
      {
        q: "How will Techsoul make money?",
        a: [
          "The core stays free. The plans, in order: private and priority problems for companies; talent discovery, where companies browse proven portfolios of accepted solutions; and a small platform fee on rewards once paid rewards exist through a payment partner.",
        ],
      },
      {
        q: "Can companies use it today?",
        a: [
          "Yes, for public problems. Private problems and team workspaces are on the roadmap. See the For teams page for what’s available now and what’s planned.",
        ],
      },
    ],
  },
];

/** The four questions shown on the landing page. */
export const FAQ_PREVIEW: FaqItem[] = [FAQ[0].items[1], FAQ[1].items[0], FAQ[2].items[0], FAQ[3].items[0]];
