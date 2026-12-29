export type WhatsNewEntry = {
  version: string;
  date: string;
  title: string;
  items: string[];
};
// Newest first. Add an entry (and bump package.json) only for changes students can see.
export const WHATS_NEW: WhatsNewEntry[] = [
  {
    version: "1.12.1",
    date: "2026-12-29",
    title: "One sign-out",
    items: [
      "Your teacher’s website can now open at a second address. <strong>Sign out</strong> signs you out of this browser at both.",
      "If the second address did not finish, the page says so and has a button to try again.",
    ],
  },
  {
    version: "1.12.0",
    date: "2026-12-27",
    title: "Tiles for long answers",
    items: [
      "Long answers now come as <strong>tiles</strong>: fill the blanks from the word bank.",
      "sin, cos, ln and the other function keys add the brackets for you.",
      "Hold the power key for a square. In integrals, one key adds <strong>+ C</strong>.",
      "Tap a <strong>blue part of the question</strong> to copy it into your answer.",
      "Fewer fractions, and shorter answers to type.",
    ],
  },
  {
    version: "1.11.0",
    date: "2026-12-27",
    title: "Limits",
    items: [
      "<strong>Limits</strong> is open for practice: 16 skills in 6 levels, from substituting to infinite limits, 0/0, squeeze, continuity, x → ±∞ and L’Hôpital’s rule. Your progress in the other topics stays as it is.",
      "Answer a limit with an exact number, <strong>∞</strong>, <strong>−∞</strong> or <strong>DNE</strong>. The math keyboard has the keys ∞ and DNE.",
      "When a limit is ∞ or −∞, DNE is not enough: say which one it is.",
      "In Limits and Integrals, the second hint now also says in one sentence what to look at in your question. On a phone, each new hint now scrolls into view above the keyboard.",
      "A tab that was open before this update can say that you signed out. You did not: reload it, and your progress is there.",
    ],
  },
  {
    version: "1.10.0",
    date: "2026-12-27",
    title: "Days in a row, and a leaderboard",
    items: [
      "<strong>5 questions right</strong> make a day. Five segments above the question fill as you go, then you see your <strong>days in a row</strong>. You can take two days off each week. Days on which you did 5 or more questions in the last month count already.",
      "Signed in, the trophy opens the <strong>leaderboard</strong> of this week. If you are in the top 3 of your class or the top 5 of all classes, other signed-in students see a short form of your name and how many questions you got right this week. To hide yourself, select your name in Practice.",
      "When you are all caught up, <strong>Keep practicing</strong> goes on with the skills you have learned.",
      "The daily reminder stays away on a day when you already got 5 questions right.",
    ],
  },
  {
    version: "1.9.0",
    date: "2026-12-26",
    title: "A sound for each correct answer",
    items: [
      "Each correct answer now has a <strong>sound</strong>, one step higher than the last one. At 10 in a row it plays twice, at 20 three times. A wrong answer makes no sound.",
      "To turn the sound off, select the speaker at the top right of the question. This device remembers your choice. An iPhone in silent mode plays no sound.",
      "The answer box turns green when you are right, and Check answer goes down when you press it.",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-12-26",
    title: "A daily reminder on your phone",
    items: [
      "Signed in, you can turn on a <strong>Daily reminder</strong>: select your name at the top of the page, then the switch. It comes once a day, at the time you choose.",
      "On an iPhone or iPad, first add practice to your Home Screen, open it from the icon and sign in there.",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-12-26",
    title: "Sign in with your account",
    items: [
      "Sign in with a <strong>username and password</strong>. Login codes no longer work: ask your teacher for a new slip to make your account.",
      "If this device already has practice when you sign in, you are asked <strong>Is this practice yours?</strong> before anything is saved online.",
      "If your sign-in ends by itself, practice that was not saved online yet is kept on this device and comes back when you sign in again.",
      "<strong>Sign out</strong> saves your progress first and signs out only this device.",
      "In practice opened from an iPhone Home Screen icon, you sign in inside the page.",
    ],
  },
  {
    version: "1.6.1",
    date: "2026-12-24",
    title: "Practice in two tabs",
    items: [
      "You can keep practice open in two tabs of one browser: both use the same progress. Before, the tab that saved last could replace what you did in the other one.",
      "When you come back to a tab, it shows your newest progress and the question that is open there. An answer that you typed but did not check is not kept.",
      "A tab that was open before this update can say that you signed out. You did not: reload it, and your progress is there.",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-12-24",
    title: "Integrals",
    items: [
      "<strong>Integrals</strong> is open for practice: 20 skills in 7 levels, from the table to substitution, definite integrals, integration by parts, polynomial fractions and improper integrals. Your derivatives progress stays as it is.",
      "Change the topic at any time from the first screen. Your open question in the other topic waits for you.",
      "Integrals answers need a capital <strong>C</strong> when you integrate, and the exact value when there are limits. If an improper integral has no finite value, answer <strong>diverges</strong>. The math keyboard has a key for each.",
      "<strong>Progress</strong> shows one topic at a time, with a switch when you have practiced both.",
      "<strong>Roadmap</strong> beside a question now opens the roadmap of your topic.",
      "Fixed: an answer like 7e − 7 is read as 7·e − 7, no longer as a very small number.",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-12-23",
    title: "Topics and roadmaps",
    items: [
      "The first screen now lists four topics: Limits, Derivatives, Integrals, and Graphs and tables. Derivatives is open for practice; the others are coming soon.",
      "Select the site logo to see the topics again; Continue practicing takes you back to your question.",
      "New <strong>Roadmaps</strong> page: one loop each for limits, derivatives and integrals. Pick an example, answer yes or no at each box, and watch the expression go round until you reach the answer.",
      "Select any box in a roadmap to see an example use it, or press Play to watch a whole example.",
      "While you practice, <strong>Roadmap</strong> at the right of the question title opens the derivatives roadmap. It is not a hint.",
      "Fixed: after you select Skip on the math keyboard, the next question takes your typing right away.",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-10-22",
    title: "Save your progress online",
    items: [
      "Your teacher can give you a login code. <strong>Sign in</strong> with it, and your progress is saved online, so you can continue on any device with the same code.",
      "Practice saves online soon after your answers. With no internet it keeps working, and it saves online when you are back.",
      "If two devices practiced offline, you choose which copy to keep. The other copy stays as a local backup.",
      "Signing in is optional. Without it, practice keeps your progress only on this device, as before.",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-10-21",
    title: "Simpler numbers, a smarter path",
    items: [
      "Questions use small numbers now, so you practice the rule, not long multiplication. Formulas read the textbook way, like 15x⁸ and ln x − 15eˣ.",
      "Practice now estimates how well you know each skill, as a percentage on your path. One mixed question can show which rule needs work, so you get fewer extra checks and reach new rules sooner.",
      "A new learning path: the product rule comes earlier, and three combination skills build up from two rules to harder mixes.",
      "New skill: <strong>abstract functions</strong>. Differentiate expressions with <em>f</em> and <em>g</em>, like f(x³) or f(x)·g(x); the keyboard shows f(▫), f′(▫), g(▫) and g′(▫) for these questions.",
      "On iPhone, add practice to your Home Screen so Safari keeps your progress.",
      "Your first answer no longer shows <strong>Check your input</strong> on a slow connection: the checker now loads while you read the question.",
    ],
  },
  {
    version: "1.2.1",
    date: "2026-09-27",
    title: "The whole keyboard on iPhone",
    items: [
      "On iPhone, the bottom row of the math keyboard (arrows, ln, 0, and Check) is no longer cut off at the bottom of the screen.",
      "On iPhone, the page no longer jumps when you type a fraction, a power, or a square root.",
      "If your saved progress can’t be opened, practice now says so and offers <strong>Reload</strong>, instead of waiting forever or quietly starting a session that isn’t saved.",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-09-27",
    title: "A new math keyboard",
    items: [
      "The math keyboard is now one page, laid out like a calculator, in the same math font as the questions. Empty boxes show where you type next.",
      "Many keys have a second symbol, such as sin⁻¹ on sin, ÷ on the fraction key, and letters on the numbers. <strong>Hold a key</strong> to see it, then let go to type it, or tap <strong>⇧</strong> first.",
      "The blue key at the bottom right checks your answer, then takes you to the next question. <strong>Hint?</strong> and <strong>Skip</strong> are at the top of the keyboard.",
      "On every device, your result shows right in the answer box. If something can’t be checked, the line under the box says what to fix.",
    ],
  },
  {
    version: "1.1.1",
    date: "2026-09-26",
    title: "See what changed",
    items: [
      "After an update, this window shows what is new the next time you open practice.",
      "Reopen it any time from <strong>What’s new</strong> at the bottom of the page, next to the version number.",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-09-26",
    title: "Basic and Mixed practice",
    items: [
      "Each skill now has a <strong>Basic</strong> line, then a <strong>Mixed</strong> line that combines it with rules you have passed. Open <strong>Progress</strong> to see both.",
      "The math keyboard has two pages. The first row shows the variables this question uses.",
      "The question stays visible while the math keyboard is open.",
      "The page follows your device’s light or dark setting, and screen readers can read formulas aloud.",
      "Answer fields and buttons have clearer outlines, and an unreadable progress code now tells you what to do.",
    ],
  },
];
const parse = (v: string) =>
  /^\d+\.\d+\.\d+$/.test(v) ? v.split(".").map(Number) : undefined;
export function compareVersions(a: string, b: string): number {
  const x = parse(a)!,
    y = parse(b)!;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
/** Entries newer than `seen`; an unreadable or missing marker counts as nothing seen. */
export function unseenEntries(
  entries: WhatsNewEntry[],
  seen: string | null | undefined,
): WhatsNewEntry[] {
  if (!seen || !parse(seen)) return entries;
  return entries.filter((e) => compareVersions(e.version, seen) > 0);
}
