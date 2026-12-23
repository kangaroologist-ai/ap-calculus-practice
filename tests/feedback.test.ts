import { describe, expect, it } from "vitest";
import {
  barsNote,
  incorrectFeedback,
  incorrectFeedbackText,
} from "../src/feedback";
import type { AnswerKind } from "../src/types";

describe("incorrect answer feedback", () => {
  it("mentions an inner derivative only for chain or nested skills", () => {
    expect(
      incorrectFeedbackText({ supportingSkills: ["power"] }),
    ).toBe("Check the rule for each part.");
    expect(
      incorrectFeedbackText({ supportingSkills: ["power", "chain"] }),
    ).toBe("Check the rule and the inner derivative.");
    expect(
      incorrectFeedbackText({
        requiredSkills: ["nested"],
        supportingSkills: ["power"],
      }),
    ).toBe("Check the rule and the inner derivative.");
    expect(
      incorrectFeedbackText({
        requiredSkills: [],
        supportingSkills: ["chain"],
      }),
    ).toBe("Check the rule for each part.");
  });

  const message = (answerKind: AnswerKind | undefined, code: string) => {
    const { lead, text } = incorrectFeedback(
      { answerKind, supportingSkills: ["power"] },
      code,
    );
    return `${lead} ${text}`.trim();
  };

  it("keeps the messages of derivative questions", () => {
    expect(message(undefined, "different")).toBe(
      "Not quite. Check the rule for each part.",
    );
    expect(message(undefined, "domain")).toBe(
      "Check the domain. Your expression is undefined at a point where the derivative exists.",
    );
  });

  it("speaks about the integral in Integrals questions", () => {
    expect(message("antiderivative", "different")).toBe(
      "Not quite. Differentiate your answer to check it.",
    );
    expect(message("antiderivative", "constant")).toBe(
      "Your antiderivative is right, but + C is missing.",
    );
    for (const kind of ["value", "improper"] as const) {
      expect(message(kind, "different")).toBe(
        "Not quite. Check the antiderivative and the limits.",
      );
      expect(message(kind, "exact")).toBe(
        "Not quite. Give the exact value, not a decimal.",
      );
    }
    for (const kind of ["antiderivative", "value", "improper"] as const)
      expect(message(kind, "domain")).not.toContain("derivative");
  });

  it("puts the student's argument into the reminder for missing bars", () => {
    expect(barsNote("x")).toBe(
      "Write $\\ln\\left|x\\right|$: $x$ can be negative here.",
    );
  });
});
