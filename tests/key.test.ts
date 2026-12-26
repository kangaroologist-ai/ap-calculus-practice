import { describe, expect, it } from "vitest";
import { keyOf, usernameOf } from "../src/key";

// Fixed values that the accounts service uses too: with another value nobody can sign in here.
describe("the key of a password", () => {
  it("is the fixed value for a plain password", async () => {
    await expect(keyOf("ada1", "correct horse")).resolves.toBe(
      "zZ19yw23_q43lzNcODcti4S06KmgfGGeW51NFnvrbrY",
    );
  });

  it("reads the username in lower case and the password in NFKC", async () => {
    const value = "Yy9Vk5WayG3EGBr_2EzMomkddq9pz1jHNlaL6eFpLR4";
    await expect(keyOf("Benno22", "ｐａss wörd é")).resolves.toBe(value);
    await expect(keyOf(" benno22 ", "pass wörd é")).resolves.toBe(value);
    expect(usernameOf("  Benno22 ")).toBe("benno22");
  });
});
