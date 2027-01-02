// Certification and badge phases on the Roadmap (M23, design spec 23.4). App only: the tracker
// artifact doesn't show them. They sit between and after the numbered phases (PHASES in the
// tracker) in date order and are unnumbered, so every `l{phase}-{task}` id stays put.
//
// Their rows reuse existing ids: a certification phase shows its certification's steps (`c{n}-{t}`,
// one tick shared with Certifications), a badge phase its courses (`cr{n}`, one tick shared with
// Courses & badges). No new id prefix. A stage's key is its open-state and filter key: it never
// changes, and never starts with `phase-` or `cert-` (the Certifications page's section keys).

interface StageBase {
  /** Open-state and filter key ("exam-aif-c01"). Never changes. */
  key: string;
  /** The words after "Certification · " or "Badges · " ("AWS AI Practitioner (AIF-C01)"). */
  title: string;
  /** ISO dates, inclusive. */
  start: string;
  end: string;
  /** Shown at the top of the open card, `small` `muted`. */
  note: string;
}

export interface CertStage extends StageBase {
  kind: "cert";
  /** The certification's CERTS array index (its ids are `c{cert + 1}-…`). */
  cert: number;
  /** "65 questions · 90 min · pass mark 700 · $100", in the number face. */
  facts: string;
  /** A retired roadmap task whose learning resources show under step 1. */
  resourcesFrom?: string;
}

export interface BadgeStage extends StageBase {
  kind: "badges";
  /** Course ids (`cr{n}`), in the order to do them. Counted in the card's head. */
  core: string[];
  /** Course ids, listed after the core ones and never counted. Every course with a price is here. */
  optional: string[];
}

export type Stage = CertStage | BadgeStage;

/** The voucher and mock-exam note every certification phase starts with. */
const EXAM_NOTE =
  "Only Mock 1 is official: AWS has one Official Practice Exam per certification, it needs a Skill Builder subscription ($29 a month), and a retake shows the same questions in a new order. Take Mocks 2 and 3 from another source you choose. A pass earns a 50% voucher for your next AWS exam.";

/** In date order. Append only; a key never changes. */
export const STAGES: readonly Stage[] = [
  {
    kind: "cert",
    key: "exam-aif-c01",
    title: "AWS AI Practitioner (AIF-C01)",
    start: "2027-02-08",
    end: "2027-02-21",
    cert: 0,
    facts: "65 questions · 90 min · pass mark 700 · $100",
    note: EXAM_NOTE,
  },
  {
    kind: "badges",
    key: "badges-claude",
    title: "Claude Academy",
    start: "2027-02-22",
    end: "2027-02-28",
    core: ["cr28", "cr17", "cr18", "cr20", "cr26", "cr27", "cr25"],
    optional: ["cr12", "cr19", "cr14"],
    note: "Free. Claude Academy limits how many badges you can earn in a day: check the limit there and spread these over the week.",
  },
  {
    kind: "badges",
    key: "badges-openai",
    title: "OpenAI",
    start: "2027-03-22",
    end: "2027-03-25",
    core: ["cr4", "cr5", "cr6", "cr7", "cr8"],
    optional: ["cr33", "cr9", "cr10", "cr11", "cr45", "cr46", "cr47"],
    note: "Free. Each badge needs 80% or more on the course's assessment. Optimize AI Application Performance builds on the evals from Phase 7.",
  },
  {
    kind: "cert",
    key: "exam-saa-c03",
    title: "AWS Solutions Architect Associate (SAA-C03)",
    start: "2027-04-01",
    end: "2027-04-28",
    cert: 6,
    facts: "65 questions · 130 min · pass mark 720 · $150",
    note: `${EXAM_NOTE} Book it with the 50% voucher from AIF-C01.`,
  },
  {
    kind: "badges",
    key: "badges-msft-google-mongodb",
    title: "Microsoft, Google and more",
    start: "2027-04-29",
    end: "2027-05-05",
    core: ["cr34", "cr35", "cr37", "cr40", "cr41"],
    optional: ["cr36", "cr38", "cr39", "cr42", "cr43", "cr44"],
    note: "Microsoft Applied Skills: each is a 45-minute lab assessment, with a 72-hour wait before another attempt. Google Skills labs use credits; the free plan's monthly credits may not cover all four. MongoDB University courses, the AWS microcredential and the Databricks accreditation are free.",
  },
  {
    kind: "cert",
    key: "exam-aip-c01",
    title: "AWS Generative AI Developer Professional (AIP-C01)",
    start: "2027-05-20",
    end: "2027-06-16",
    cert: 2,
    facts: "75 questions · 180 min · pass mark 750 · $300",
    note: `${EXAM_NOTE} Book it with the 50% voucher from SAA-C03.`,
    resourcesFrom: "l7-5",
  },
];

/** "Certification · AWS AI Practitioner (AIF-C01)", "Badges · Claude Academy". */
export const stageLabel = (stage: Pick<Stage, "kind" | "title">) => `${stage.kind === "cert" ? "Certification" : "Badges"} · ${stage.title}`;
