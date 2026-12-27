import { describe, expect, test } from "vitest";
import { appleDevice, REMINDER_TIMES, reminderRow, timeLabel, type Device } from "../src/reminder";

const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.1 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 Chrome/142.0 Mobile Safari/537.36";
const device = (more: Partial<Device>): Device => ({ userAgent: ANDROID, touchPoints: 5, fromIcon: false, canPush: true, permission: "default", ...more });

test("half hours from 7:00 AM to 9:30 PM", () => {
  expect(REMINDER_TIMES.map(timeLabel)).toHaveLength(30);
  expect([timeLabel(420), timeLabel(690), timeLabel(720), timeLabel(1200), timeLabel(REMINDER_TIMES.at(-1)!)])
    .toEqual(["7:00 AM", "11:30 AM", "12:00 PM", "8:00 PM", "9:30 PM"]);
});
test("an iPad says that it is a Mac", () => {
  expect([appleDevice({ userAgent: SAFARI, touchPoints: 5 }), appleDevice({ userAgent: MAC, touchPoints: 5 }), appleDevice({ userAgent: MAC, touchPoints: 0 }), appleDevice(device({}))])
    .toEqual(["iPhone", "iPad", undefined, undefined]);
});
describe("what the row shows", () => {
  test.each([
    ["Safari on an iPhone, which has no push outside the icon", { userAgent: SAFARI, canPush: false, permission: undefined }, "install"],
    ["the icon on an iPhone", { userAgent: SAFARI, fromIcon: true }, "ready"],
    ["the icon on an iPhone that is too old for push", { userAgent: SAFARI, fromIcon: true, canPush: false }, "none"],
    ["an iPad in Safari", { userAgent: MAC, canPush: false }, "install"],
    ["a Mac", { userAgent: MAC, touchPoints: 0 }, "ready"],
    ["Android", {}, "ready"],
    ["Android, allowed", { permission: "granted" }, "ready"],
    ["Android, not allowed", { permission: "denied" }, "denied"],
    ["a browser inside another app", { canPush: false }, "none"],
  ] satisfies [string, Partial<Device>, string][])("%s", (_, more, row) => {
    expect(reminderRow(device(more))).toBe(row);
  });
});
