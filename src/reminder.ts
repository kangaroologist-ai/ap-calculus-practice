// What the row "Daily reminder" shows on this device, without the DOM. The rules are F47 of docs/spec.md.

/** Half hours from 7:00 AM to 9:30 PM, in minutes after midnight. The service takes no others. */
export const REMINDER_TIMES: readonly number[] = Array.from({ length: 30 }, (_, i) => 420 + 30 * i);

export function timeLabel(minute: number): string {
  const hour = Math.floor(minute / 60);
  return `${((hour + 11) % 12) + 1}:${String(minute % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

export interface Device {
  userAgent: string;
  // An iPad says that it is a Mac; only its touch screen gives it away.
  touchPoints: number;
  fromIcon: boolean;
  canPush: boolean;
  permission: NotificationPermission | undefined;
}
export const appleDevice = ({ userAgent, touchPoints }: Pick<Device, "userAgent" | "touchPoints">) =>
  /iPhone|iPod/.test(userAgent)
    ? "iPhone"
    : /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)
      ? "iPad"
      : undefined;

export type ReminderRow =
  // This browser cannot get a reminder at all.
  | "none"
  // iPhone and iPad: only the Home Screen icon can, so the switch shows how to add it.
  | "install"
  // The student said no to the browser's question. Only the settings can change that.
  | "denied"
  | "ready";
export function reminderRow(device: Device): ReminderRow {
  if (appleDevice(device) && !device.fromIcon) return "install";
  if (!device.canPush) return "none";
  return device.permission === "denied" ? "denied" : "ready";
}
