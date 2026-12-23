import type { Question } from "./types";

type FeedbackQuestion = Pick<
  Question,
  "requiredSkills" | "supportingSkills" | "answerKind"
>;

export function incorrectFeedbackText(question: FeedbackQuestion): string {
  if (question.answerKind === "antiderivative")
    return "Differentiate your answer to check it.";
  if (question.answerKind) return "Check the antiderivative and the limits.";
  const skills = question.requiredSkills ?? question.supportingSkills;
  const usesInnerDerivative = skills.some(
    (skill) => skill === "chain" || skill === "nested",
  );
  return usesInnerDerivative
    ? "Check the rule and the inner derivative."
    : "Check the rule for each part.";
}

/** The message of a wrong answer: a bold lead and the text after it. */
export function incorrectFeedback(
  question: FeedbackQuestion,
  code: string,
): { lead: string; text: string } {
  switch (code) {
    case "constant":
      return {
        lead: "Your antiderivative is right, but + C is missing.",
        text: "",
      };
    case "exact":
      return {
        lead: "Not quite.",
        text: "Give the exact value, not a decimal.",
      };
    case "domain":
      return {
        lead: "Check the domain.",
        text:
          question.answerKind === undefined
            ? "Your expression is undefined at a point where the derivative exists."
            : question.answerKind === "antiderivative"
              ? "Your expression is undefined at a point where the integrand exists."
              : "Your expression has no real value.",
      };
    default:
      return { lead: "Not quite.", text: incorrectFeedbackText(question) };
  }
}

/** The reminder for missing bars; formulas stand between dollar signs. */
export function barsNote(argument: string): string {
  return `Write $\\ln\\left|${argument}\\right|$: $${argument}$ can be negative here.`;
}
