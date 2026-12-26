import { afterEach, describe, expect, test, vi } from "vitest";
import { SOUND_OFF_KEY, fileOfStep, repeats, rereadSound, setSoundOff, soundIsOff, vibration } from "../src/sound";

function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}
afterEach(() => vi.unstubAllGlobals());

describe("the sound of a correct answer", () => {
  test("goes round five steps without a top", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 11, 501].map(fileOfStep)).toEqual([0, 1, 2, 3, 4, 0, 1, 0, 0]);
  });

  test("plays the step again at each ten in a row, at most five times", () => {
    expect([0, 1, 9, 10, 11, 19, 20, 21, 30, 40, 50, 100].map(repeats)).toEqual([
      1, 1, 1, 2, 1, 1, 3, 1, 4, 5, 5, 5,
    ]);
  });

  test("gives one short tap for each play", () => {
    expect(vibration(1)).toEqual([12]);
    expect(vibration(3)).toEqual([12, 298, 12, 298, 12]);
  });

  test("is on until the student turns it off, and the device remembers", () => {
    vi.stubGlobal("localStorage", storage());
    vi.stubGlobal("window", {});
    rereadSound();
    expect(soundIsOff()).toBe(false);
    setSoundOff(true);
    expect(localStorage.getItem(SOUND_OFF_KEY)).toBe("true");
    rereadSound();
    expect(soundIsOff()).toBe(true);
    setSoundOff(false);
    expect(localStorage.getItem(SOUND_OFF_KEY)).toBeNull();
  });

  test("keeps the choice for the visit when the browser stores nothing", () => {
    vi.stubGlobal("window", {});
    const refuse = () => {
      throw Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse, removeItem: refuse });
    setSoundOff(true);
    expect(soundIsOff()).toBe(true);
    setSoundOff(false);
    expect(soundIsOff()).toBe(false);
  });
});
